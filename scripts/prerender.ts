import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { DEFAULT_WEBSITE_DATA } from '../src/data/defaultData';
import { SITE_CONFIG } from '../src/data/siteConfig';
import { CalculatorMeta } from '../src/data/calculators';
import { SERVICES } from '../src/data/services';
import { CategoryMeta, ColumnArticle } from '../src/types';

const ROOT_DIR = process.cwd();
const DIST_DIR = path.join(ROOT_DIR, 'dist');
const SSR_DIR = path.join(ROOT_DIR, 'dist-ssr');

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function toRfc822(dateStr: string): string {
  const parsed = new Date(`${dateStr}T09:00:00+09:00`);
  return Number.isNaN(parsed.getTime()) ? new Date().toUTCString() : parsed.toUTCString();
}

async function prerender() {
  const templatePath = path.join(DIST_DIR, 'index.html');
  if (!fs.existsSync(templatePath)) {
    throw new Error(`Client build template not found at ${templatePath}`);
  }

  const template = fs.readFileSync(templatePath, 'utf-8');
  const ssrEntryPath = path.join(SSR_DIR, 'entry-server.js');
  const ssrEntryUrl = pathToFileURL(ssrEntryPath).href;
  const { render, getPrerenderData } = (await import(ssrEntryUrl)) as {
    render: (url: string) => { html: string; head: string; status: number };
    getPrerenderData: () => {
      routes: string[];
      columns: ColumnArticle[];
      categories: CategoryMeta[];
      calculators: CalculatorMeta[];
    };
  };

  const { routes, columns, categories, calculators } = getPrerenderData();

  for (const routePath of routes) {
    const { html, head } = render(routePath);
    const pageHtml = template
      .replace('<!--app-head-->', head)
      .replace('<!--app-html-->', html);

    const outFile =
      routePath === '/'
        ? path.join(DIST_DIR, 'index.html')
        : path.join(DIST_DIR, routePath.replace(/^\/|\/$/g, ''), 'index.html');

    fs.mkdirSync(path.dirname(outFile), { recursive: true });
    fs.writeFileSync(outFile, pageHtml, 'utf-8');
    console.log(`[SSG] Generated ${path.relative(ROOT_DIR, outFile)}`);
  }

  // Generate static 404.html for GitHub Pages
  const notFound = render('/404/');
  const notFoundHtml = template
    .replace('<!--app-head-->', notFound.head)
    .replace('<!--app-html-->', notFound.html);
  fs.writeFileSync(path.join(DIST_DIR, '404.html'), notFoundHtml, 'utf-8');
  console.log('[SSG] Generated dist/404.html');

  // Determine latest update date dynamically from columns
  const latestArticleDate =
    columns.reduce((latest, col) => {
      const candidate = col.updatedAt || col.publishedAt;
      return candidate > latest ? candidate : latest;
    }, '2026-07-18') || '2026-07-18';

  // Generate sitemap.xml
  const baseUrl = SITE_CONFIG.siteUrl.replace(/\/$/, '');
  const sitemapUrls = [
    { loc: `${baseUrl}/`, lastmod: latestArticleDate, priority: '1.0' },
    { loc: `${baseUrl}/columns/`, lastmod: latestArticleDate, priority: '0.9' },
    ...categories.map((cat) => {
      const catCols = columns.filter((col) => col.categorySlug === cat.slug);
      const catLastMod =
        catCols[0]?.updatedAt || catCols[0]?.publishedAt || latestArticleDate;
      return {
        loc: `${baseUrl}/columns/category/${cat.slug}/`,
        lastmod: catLastMod,
        priority: '0.8',
      };
    }),
    ...columns.map((col) => ({
      loc: `${baseUrl}/columns/${col.slug}/`,
      lastmod: col.updatedAt || col.publishedAt,
      priority: '0.8',
    })),
    ...SERVICES.map((service) => ({
      loc: `${baseUrl}/services/${service.slug}/`,
      lastmod: service.updatedAt,
      priority: '0.9',
    })),
    { loc: `${baseUrl}/calculators/`, lastmod: calculators[0]?.updatedAt || latestArticleDate, priority: '0.9' },
    ...calculators.map((calc) => ({
      loc: `${baseUrl}/calculators/${calc.slug}/`,
      lastmod: calc.updatedAt,
      priority: '0.9',
    })),
  ];

  const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemapUrls
  .map(
    (entry) => `  <url>
    <loc>${escapeXml(entry.loc)}</loc>
    <lastmod>${escapeXml(entry.lastmod)}</lastmod>
    <priority>${entry.priority}</priority>
  </url>`,
  )
  .join('\n')}
</urlset>
`;
  fs.writeFileSync(path.join(DIST_DIR, 'sitemap.xml'), sitemapXml, 'utf-8');
  console.log('[SSG] Generated dist/sitemap.xml');

  // Generate rss.xml
  const rssXml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(`${SITE_CONFIG.siteName} 세무 칼럼`)}</title>
    <link>${escapeXml(`${baseUrl}/columns/`)}</link>
    <description>${escapeXml(SITE_CONFIG.defaultDescription)}</description>
    <language>ko</language>
    <lastBuildDate>${toRfc822(latestArticleDate)}</lastBuildDate>
    <atom:link href="${escapeXml(`${baseUrl}/rss.xml`)}" rel="self" type="application/rss+xml" />
${columns
  .map(
    (col) => `    <item>
      <title>${escapeXml(col.title)}</title>
      <link>${escapeXml(`${baseUrl}/columns/${col.slug}/`)}</link>
      <guid isPermaLink="true">${escapeXml(`${baseUrl}/columns/${col.slug}/`)}</guid>
      <pubDate>${toRfc822(col.publishedAt)}</pubDate>
      <category>${escapeXml(col.category)}</category>
      <author>${escapeXml(`${SITE_CONFIG.email} (${col.author})`)}</author>
      <description>${escapeXml(col.excerpt)}</description>
    </item>`,
  )
  .join('\n')}
  </channel>
</rss>
`;
  fs.writeFileSync(path.join(DIST_DIR, 'rss.xml'), rssXml, 'utf-8');
  console.log('[SSG] Generated dist/rss.xml');

  // Generate robots.txt
  const robotsTxt = `User-agent: *
Allow: /

Sitemap: ${baseUrl}/sitemap.xml
`;
  fs.writeFileSync(path.join(DIST_DIR, 'robots.txt'), robotsTxt, 'utf-8');
  console.log('[SSG] Generated dist/robots.txt');

  // Generate llms.txt for AI crawlers
  const llmsTxt = `# ${SITE_CONFIG.siteName}

> ${SITE_CONFIG.defaultDescription}

- 대표 세무사: ${DEFAULT_WEBSITE_DATA.representative.name}
- 전화번호: ${SITE_CONFIG.phone}
- 이메일: ${SITE_CONFIG.email}
- 주소: ${SITE_CONFIG.address}
- 주요 업무: 부동산 상속세 신고, 부동산 증여세·양도소득세 신고 및 자문
- 주요 수행 지역: ${DEFAULT_WEBSITE_DATA.regionsCovered.join(', ')} 등
- 상담 방법: 전화 또는 이메일 문의
- RSS 피드: ${baseUrl}/rss.xml
- 사이트맵: ${baseUrl}/sitemap.xml

## 주요 페이지
- [홈](${baseUrl}/): 업무분야, 주요 수행 지역과 취급 부동산, 상담 문의, 세무사 소개, 오시는 길
- [세무 칼럼 매거진](${baseUrl}/columns/): 세무회계 정아의 부동산·세금 칼럼 목록
- [세금 계산기](${baseUrl}/calculators/): 김소정 세무사가 설계한 부동산 세금 계산기 모음

## 핵심 서비스
${SERVICES.map((service) => `- [${service.title}](${baseUrl}/services/${service.slug}/): ${service.intro.join(' ')} 업무 범위: ${service.scope.map((item) => item.title).join(', ')}`).join('\n')}

## 세금 계산기
${calculators.map((calc) => `- [${calc.title}](${baseUrl}/calculators/${calc.slug}/) [${calc.basis}]: ${calc.description}`).join('\n')}

## 칼럼 카테고리
${categories.map((cat) => `- [${cat.name}](${baseUrl}/columns/category/${cat.slug}/): ${cat.description}`).join('\n')}

## 발행 칼럼 (${columns.length}건)
${columns
  .map(
    (col) =>
      `- [${col.title}](${baseUrl}/columns/${col.slug}/) [${col.category} · ${col.publishedAt}]: ${col.excerpt}`,
  )
  .join('\n')}
`;
  fs.writeFileSync(path.join(DIST_DIR, 'llms.txt'), llmsTxt, 'utf-8');
  console.log('[SSG] Generated dist/llms.txt');

  // Ensure .nojekyll exists for GitHub Pages
  fs.writeFileSync(path.join(DIST_DIR, '.nojekyll'), '', 'utf-8');

  // Preserve CNAME file if present in root or public/
  const rootCname = path.join(ROOT_DIR, 'CNAME');
  const distCname = path.join(DIST_DIR, 'CNAME');
  if (fs.existsSync(rootCname) && !fs.existsSync(distCname)) {
    fs.copyFileSync(rootCname, distCname);
    console.log('[SSG] Preserved CNAME -> dist/CNAME');
  }

  // Clean temporary SSR bundle directory
  if (fs.existsSync(SSR_DIR)) {
    fs.rmSync(SSR_DIR, { recursive: true, force: true });
  }
}

prerender().catch((err) => {
  console.error('[SSG] Prerender failed:', err);
  process.exit(1);
});
