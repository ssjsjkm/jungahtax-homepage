import { Marked, Tokens } from 'marked';
import yaml from 'yaml';
import { getCategoryByName } from '../data/categories';
import { SITE_CONFIG } from '../data/siteConfig';
import { ColumnArticle, FaqItem } from '../types';

interface RawFrontmatter {
  title?: string;
  slug?: string;
  category?: string;
  excerpt?: string;
  coverImage?: string;
  author?: string;
  publishedAt?: string | Date;
  updatedAt?: string | Date;
  status?: string;
  tags?: string[];
  seoTitle?: string;
  seoDescription?: string;
  featured?: boolean;
  readingTime?: string;
  keyTakeaways?: string[];
  faq?: FaqItem[];
  relatedColumns?: string[];
  relatedSlugs?: string[];
}

function normalizeDateValue(value: unknown, fallback = '2026-01-01'): string {
  if (!value) return fallback;
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString().slice(0, 10);
  }
  const str = String(value).trim();
  return str ? str.slice(0, 10) : fallback;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function slugifyHeading(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/<[^>]+>/g, '')
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .replace(/\s+/g, '-');
}

function splitFrontmatter(raw: string): { data: RawFrontmatter; content: string } {
  const normalized = raw.replace(/\r\n/g, '\n');
  if (!normalized.startsWith('---\n')) {
    return { data: {}, content: normalized };
  }

  const endIndex = normalized.indexOf('\n---\n', 4);
  if (endIndex === -1) {
    return { data: {}, content: normalized };
  }

  const yamlBlock = normalized.slice(4, endIndex);
  const body = normalized.slice(endIndex + 5).trim();
  const parsed = (yaml.parse(yamlBlock) || {}) as RawFrontmatter;
  return { data: parsed, content: body };
}

function extractFaqSection(markdown: string): { bodyWithoutFaq: string; faqs: FaqItem[] } {
  const lines = markdown.split('\n');
  const faqStartIdx = lines.findIndex((line) => /^##\s+(FAQ|자주\s*묻는\s*질문)\s*$/i.test(line.trim()));

  if (faqStartIdx === -1) {
    return { bodyWithoutFaq: markdown, faqs: [] };
  }

  let faqEndIdx = lines.length;
  for (let i = faqStartIdx + 1; i < lines.length; i++) {
    if (/^##\s+/.test(lines[i].trim())) {
      faqEndIdx = i;
      break;
    }
  }

  const faqLines = lines.slice(faqStartIdx + 1, faqEndIdx);
  const faqs: FaqItem[] = [];
  let currentQuestion = '';
  let currentAnswerLines: string[] = [];

  for (const line of faqLines) {
    const qMatch = line.trim().match(/^###\s+(?:Q\d*\.?\s*)?(.+)$/i);
    if (qMatch) {
      if (currentQuestion && currentAnswerLines.length > 0) {
        faqs.push({
          question: currentQuestion.trim(),
          answer: currentAnswerLines.join('\n').trim(),
        });
      }
      currentQuestion = qMatch[1];
      currentAnswerLines = [];
    } else if (currentQuestion) {
      currentAnswerLines.push(line);
    }
  }

  if (currentQuestion && currentAnswerLines.length > 0) {
    faqs.push({
      question: currentQuestion.trim(),
      answer: currentAnswerLines.join('\n').trim(),
    });
  }

  const remaining = [...lines.slice(0, faqStartIdx), ...lines.slice(faqEndIdx)].join('\n').trim();
  return { bodyWithoutFaq: remaining, faqs };
}

function createMagazineMarked(): Marked {
  const instance = new Marked({
    gfm: true,
    breaks: false,
  });

  instance.use({
    extensions: [
      {
        name: 'highlight',
        level: 'inline',
        start(src: string) {
          const idx = src.indexOf('==');
          return idx === -1 ? undefined : idx;
        },
        tokenizer(src: string) {
          const match = /^==([^=\n](?:[^\n]*?[^=\n])?)==(?!=)/.exec(src);
          if (!match) return undefined;
          const text = match[1];
          return {
            type: 'highlight',
            raw: match[0],
            text,
            tokens: this.lexer.inlineTokens(text),
          };
        },
        renderer(token) {
          const inner = this.parser.parseInline(token.tokens || []);
          return `<mark>${inner}</mark>`;
        },
      },
    ],
    renderer: {
      heading({ tokens, depth }: Tokens.Heading) {
        const inner = this.parser.parseInline(tokens);
        const plain = inner.replace(/<[^>]+>/g, '');
        const id = slugifyHeading(plain);
        return `<h${depth} id="${escapeHtml(id)}">${inner}</h${depth}>\n`;
      },
      blockquote({ tokens }: Tokens.Blockquote) {
        const innerHtml = this.parser.parse(tokens);
        const summaryPrefix =
          /^<p>(?:<strong>)?\s*(?:\[(?:핵심|요약)\]|【(?:핵심|요약)】)\s*(?:<\/strong>)?(?:\s|<br\s*\/?>)*/i;
        if (summaryPrefix.test(innerHtml)) {
          const cleaned = innerHtml
            .replace(summaryPrefix, '<p>')
            .replace(/^<p>\s*<\/p>\s*/i, '');
          return `
<aside class="magazine-callout magazine-callout-summary" aria-label="핵심 요약">
  <p class="magazine-callout-title">핵심 요약</p>
  <div class="magazine-callout-body">${cleaned}</div>
</aside>\n`;
        }

        const cautionPrefix =
          /^<p>(?:<strong>)?\s*(?:\[(?:주의|유의)\]|【(?:주의|유의)】)\s*(?:<\/strong>)?(?:\s|<br\s*\/?>)*/i;
        if (cautionPrefix.test(innerHtml)) {
          const cleaned = innerHtml
            .replace(cautionPrefix, '<p>')
            .replace(/^<p>\s*<\/p>\s*/i, '');
          return `
<aside class="magazine-callout magazine-callout-caution" aria-label="주의사항">
  <p class="magazine-callout-title">주의사항</p>
  <div class="magazine-callout-body">${cleaned}</div>
</aside>\n`;
        }

        return `<blockquote>\n${innerHtml}</blockquote>\n`;
      },
      image({ href, title, text }: Tokens.Image) {
        const altText = escapeHtml(text || '');
        const captionText = title ? escapeHtml(title) : altText;
        const safeHref = escapeHtml(href || '');
        return `
<figure class="magazine-figure">
  <img src="${safeHref}" alt="${altText}" loading="lazy" />
  ${captionText ? `<figcaption>${captionText}</figcaption>` : ''}
</figure>\n`;
      },
      link({ href, title, tokens }: Tokens.Link) {
        const inner = this.parser.parseInline(tokens);
        const rawHref = href || '#';
        const safeHref = escapeHtml(rawHref);
        const titleAttr = title ? ` title="${escapeHtml(title)}"` : '';
        const isExternal =
          /^https?:\/\//i.test(rawHref) && !rawHref.startsWith(SITE_CONFIG.siteUrl);
        if (isExternal) {
          return `<a href="${safeHref}"${titleAttr} target="_blank" rel="noopener noreferrer">${inner}</a>`;
        }
        return `<a href="${safeHref}"${titleAttr}>${inner}</a>`;
      },
      table(token: Tokens.Table) {
        let headerHtml = '';
        for (const cell of token.header) {
          const alignAttr = cell.align ? ` style="text-align:${cell.align}"` : '';
          headerHtml += `<th${alignAttr}>${this.parser.parseInline(cell.tokens)}</th>`;
        }

        let bodyHtml = '';
        for (const row of token.rows) {
          let rowHtml = '';
          for (const cell of row) {
            const alignAttr = cell.align ? ` style="text-align:${cell.align}"` : '';
            rowHtml += `<td${alignAttr}>${this.parser.parseInline(cell.tokens)}</td>`;
          }
          bodyHtml += `<tr>${rowHtml}</tr>\n`;
        }

        return `
<div class="magazine-table-wrap">
  <table>
    <thead><tr>${headerHtml}</tr></thead>
    <tbody>${bodyHtml}</tbody>
  </table>
</div>\n`;
      },
    },
  });

  return instance;
}

const magazineMarked = createMagazineMarked();

export function parseColumnMarkdown(raw: string, filePath: string): ColumnArticle {
  const { data, content } = splitFrontmatter(raw);
  const { bodyWithoutFaq, faqs: extractedFaqs } = extractFaqSection(content);
  const allFaqs = [...(Array.isArray(data.faq) ? data.faq : []), ...extractedFaqs];

  const htmlContent = magazineMarked.parse(bodyWithoutFaq) as string;
  const renderedFaqs: FaqItem[] = allFaqs.map((item) => ({
    question: item.question,
    answer: item.answer,
  }));

  const fallbackSlug = filePath
    .split('/')
    .pop()
    ?.replace(/\.md$/i, '') || 'article';

  const slug = (data.slug || fallbackSlug).trim();
  const rawCategoryName = (data.category || '기타 세무').trim();
  const normalizedCategoryName = rawCategoryName === '세무 칼럼' ? '기타 세무' : rawCategoryName;
  const matchedCategory = getCategoryByName(normalizedCategoryName);
  const categorySlug = matchedCategory ? matchedCategory.slug : 'tax-column';

  const plainLength = content.replace(/[#>*`|\-\[\]()]/g, '').trim().length;
  const readingTime = data.readingTime || `${Math.max(1, Math.ceil(plainLength / 450))}분`;

  const title = String(data.title || slug).trim();
  const excerpt = String(data.excerpt || '').trim();
  const publishedAt = normalizeDateValue(data.publishedAt, '2026-01-01');
  const updatedAt = normalizeDateValue(data.updatedAt, publishedAt);

  const rawRelated = Array.isArray(data.relatedColumns)
    ? data.relatedColumns
    : Array.isArray(data.relatedSlugs)
      ? data.relatedSlugs
      : undefined;
  const relatedSlugs = rawRelated
    ? rawRelated.map((item) => String(item).trim()).filter(Boolean)
    : undefined;

  return {
    slug,
    title,
    category: matchedCategory ? matchedCategory.name : normalizedCategoryName,
    categorySlug,
    excerpt,
    coverImage: (data.coverImage || SITE_CONFIG.defaultOgImage).trim(),
    author: (data.author || `${SITE_CONFIG.representativeName} 세무사`).trim(),
    publishedAt,
    updatedAt,
    status: data.status === 'draft' ? 'draft' : 'published',
    tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
    seoTitle: (data.seoTitle || `${title} | ${SITE_CONFIG.siteName}`).trim(),
    seoDescription: (data.seoDescription || excerpt).trim(),
    featured: Boolean(data.featured),
    readingTime,
    htmlContent,
    faqs: renderedFaqs,
    keyTakeaways: Array.isArray(data.keyTakeaways) ? data.keyTakeaways.map(String) : [],
    relatedSlugs,
  };
}
