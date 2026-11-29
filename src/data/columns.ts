import { parseColumnMarkdown } from '../lib/markdown';
import { ColumnArticle } from '../types';

const markdownFiles = import.meta.glob('/content/columns/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

const ALL_PARSED_COLUMNS: ColumnArticle[] = Object.entries(markdownFiles)
  .map(([filePath, raw]) => parseColumnMarkdown(raw, filePath))
  .sort((a, b) => (a.publishedAt < b.publishedAt ? 1 : a.publishedAt > b.publishedAt ? -1 : 0));

export const COLUMNS: ColumnArticle[] = ALL_PARSED_COLUMNS.filter(
  (article) => article.status === 'published',
);

export function getPublishedColumns(): ColumnArticle[] {
  return COLUMNS;
}

export function getFeaturedColumns(): ColumnArticle[] {
  const featured = COLUMNS.filter((col) => col.featured);
  return featured.length > 0 ? featured : COLUMNS.slice(0, 2);
}

export function getColumnsByCategorySlug(categorySlug: string): ColumnArticle[] {
  return COLUMNS.filter((col) => col.categorySlug === categorySlug);
}

export function getColumnBySlug(slug: string): ColumnArticle | undefined {
  return COLUMNS.find((col) => col.slug === slug);
}

export function getRelatedColumns(article: ColumnArticle, limit = 3): ColumnArticle[] {
  if (article.relatedSlugs !== undefined) {
    const selected: ColumnArticle[] = [];
    const seen = new Set<string>([article.slug]);

    for (const key of article.relatedSlugs) {
      const normalizedKey = key.replace(/^.*\//, '').replace(/\.md$/i, '');
      const match = COLUMNS.find(
        (col) =>
          !seen.has(col.slug) &&
          (col.slug === key || col.slug === normalizedKey || col.title === key),
      );
      if (match) {
        seen.add(match.slug);
        selected.push(match);
      }
    }

    return selected.slice(0, limit);
  }

  const sameCategory = COLUMNS.filter(
    (col) => col.slug !== article.slug && col.categorySlug === article.categorySlug,
  );
  const others = COLUMNS.filter(
    (col) => col.slug !== article.slug && col.categorySlug !== article.categorySlug,
  );
  return [...sameCategory, ...others].slice(0, limit);
}
