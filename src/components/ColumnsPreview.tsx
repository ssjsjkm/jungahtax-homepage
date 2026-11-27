import React from 'react';
import { ArrowRight, ExternalLink } from 'lucide-react';
import { COLUMNS, getFeaturedColumns } from '../data/columns';
import { SITE_CONFIG } from '../data/siteConfig';

export default function ColumnsPreview() {
  const featured = getFeaturedColumns();
  const previewColumns = featured.length >= 2 ? featured.slice(0, 3) : COLUMNS.slice(0, 3);

  return (
    <section id="columns-preview" className="bg-stone-50 border-t border-stone-200 py-16 sm:py-24">
      <div className="max-w-4xl mx-auto px-6 sm:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <h2 className="text-2xl sm:text-3xl font-serif font-semibold text-stone-900 tracking-tight">
              세무 칼럼
            </h2>
            <div className="h-0.5 w-10 bg-stone-800 mt-3" />
            <p className="text-xs sm:text-sm text-stone-500 mt-3 font-light">
              재건축·재개발 양도세, 상속·증여 및 부동산 세금의 핵심 쟁점을 정리한 매거진 칼럼입니다.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 shrink-0">
            <a
              href={SITE_CONFIG.blogUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs sm:text-sm font-medium text-stone-600 hover:text-stone-900 whitespace-nowrap"
            >
              네이버 블로그
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
            <a
              href="/columns/"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#142d54] hover:underline whitespace-nowrap"
            >
              전체 칼럼 보기
              <ArrowRight className="h-4 w-4" />
            </a>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5">
          {previewColumns.map((col) => (
            <article
              key={col.slug}
              className="bg-white border border-stone-200 rounded-xl overflow-hidden shadow-sm hover:border-stone-300 transition-colors grid grid-cols-1 sm:grid-cols-12"
            >
              <a
                href={`/columns/${col.slug}/`}
                className="sm:col-span-4 bg-stone-100 block aspect-[16/9] sm:aspect-auto sm:h-full overflow-hidden"
              >
                <img
                  src={col.coverImage}
                  alt={col.title}
                  loading="lazy"
                  className="w-full h-full object-cover"
                />
              </a>

              <div className="sm:col-span-8 p-6 flex flex-col justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500 mb-2">
                    <a
                      href={`/columns/category/${col.categorySlug}/`}
                      className="font-semibold text-[#142d54] hover:underline"
                    >
                      {col.category}
                    </a>
                    <span aria-hidden="true">·</span>
                    <time dateTime={col.publishedAt} className="tabular-nums">
                      {col.publishedAt}
                    </time>
                    <span aria-hidden="true">·</span>
                    <span>{col.author}</span>
                  </div>

                  <h3 className="text-base sm:text-lg font-serif font-bold text-stone-900 leading-snug">
                    <a href={`/columns/${col.slug}/`} className="hover:text-[#142d54] transition-colors">
                      {col.title}
                    </a>
                  </h3>

                  <p className="mt-2 text-xs sm:text-sm text-stone-600 leading-relaxed font-light">
                    {col.excerpt}
                  </p>
                </div>

                <div className="mt-4">
                  <a
                    href={`/columns/${col.slug}/`}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#142d54] hover:underline"
                  >
                    칼럼 전문 읽기
                    <ArrowRight className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
