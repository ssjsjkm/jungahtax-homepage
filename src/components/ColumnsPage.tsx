import React, { useState } from 'react';
import { ArrowRight, ExternalLink } from 'lucide-react';
import { COLUMN_CATEGORIES } from '../data/categories';
import { COLUMNS, getColumnsByCategorySlug, getFeaturedColumns } from '../data/columns';
import { SITE_CONFIG } from '../data/siteConfig';
import { CategoryMeta, ColumnArticle } from '../types';

interface ColumnsPageProps {
  activeCategory?: CategoryMeta;
}

const INITIAL_LATEST_COUNT = 4;

function renderArticleCard(article: ColumnArticle) {
  return (
    <article
      key={article.slug}
      className="bg-white border border-stone-200 rounded-xl overflow-hidden shadow-sm hover:border-stone-300 transition-colors flex flex-col"
    >
      <a
        href={`/columns/${article.slug}/`}
        className="block aspect-[16/9] bg-stone-100 overflow-hidden"
      >
        <img
          src={article.coverImage}
          alt={article.title}
          loading="lazy"
          className="w-full h-full object-cover"
        />
      </a>

      <div className="p-6 flex flex-col flex-grow justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500 mb-2.5">
            <a
              href={`/columns/category/${article.categorySlug}/`}
              className="font-semibold text-[#142d54] hover:underline"
            >
              {article.category}
            </a>
            <span aria-hidden="true">·</span>
            <time dateTime={article.publishedAt} className="tabular-nums">
              {article.publishedAt}
            </time>
            <span aria-hidden="true">·</span>
            <span>{article.author}</span>
          </div>

          <h3 className="text-base sm:text-lg font-serif font-bold text-stone-900 leading-snug">
            <a href={`/columns/${article.slug}/`} className="hover:text-[#142d54] transition-colors">
              {article.title}
            </a>
          </h3>

          <p className="mt-2.5 text-xs sm:text-sm text-stone-600 leading-relaxed font-light line-clamp-3">
            {article.excerpt}
          </p>
        </div>

        <div className="mt-5 pt-4 border-t border-stone-100 flex items-center justify-between gap-4">
          <span className="text-xs text-stone-500">읽는 시간 {article.readingTime}</span>
          <a
            href={`/columns/${article.slug}/`}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#142d54] hover:underline whitespace-nowrap shrink-0"
          >
            자세히 읽기
            <ArrowRight className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
    </article>
  );
}

export default function ColumnsPage({ activeCategory }: ColumnsPageProps) {
  const [visibleCount, setVisibleCount] = useState<number>(INITIAL_LATEST_COUNT);

  const featuredColumns = getFeaturedColumns();
  const leadFeatured = featuredColumns[0];
  const secondaryFeatured = featuredColumns.slice(1, 3);

  const categoryArticles = activeCategory
    ? getColumnsByCategorySlug(activeCategory.slug)
    : COLUMNS;

  const latestToShow = categoryArticles.slice(0, visibleCount);
  const hasMoreLatest = categoryArticles.length > visibleCount;

  return (
    <div className="bg-stone-50 py-14 sm:py-20">
      <div className="max-w-5xl mx-auto px-6 sm:px-8">
        {/* Masthead Header */}
        <header className="mb-10">
          <nav aria-label="현재 위치" className="text-xs text-stone-500 mb-4 flex items-center gap-2">
            <a href="/" className="hover:text-stone-900 transition-colors">
              홈
            </a>
            <span aria-hidden="true">/</span>
            {activeCategory ? (
              <>
                <a href="/columns/" className="hover:text-stone-900 transition-colors">
                  세무 칼럼
                </a>
                <span aria-hidden="true">/</span>
                <span className="text-stone-800 font-medium">{activeCategory.name}</span>
              </>
            ) : (
              <span className="text-stone-800 font-medium">세무 칼럼</span>
            )}
          </nav>

          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div>
              <p className="font-mono text-[11px] font-semibold text-[#142d54] tracking-widest uppercase mb-2">
                JUNG-AH TAX & REAL ESTATE JOURNAL
              </p>
              <h1 className="text-3xl sm:text-4xl font-serif font-bold text-stone-900 tracking-tight">
                {activeCategory ? activeCategory.name : '세무 칼럼'}
              </h1>
              <div className="h-0.5 w-10 bg-stone-800 mt-4" />
              <p className="mt-4 text-sm sm:text-base text-stone-600 leading-relaxed font-light max-w-2xl">
                {activeCategory
                  ? activeCategory.description
                  : '재건축·재개발 양도소득세, 부동산 상속·증여, 사업자 세무 실무에서 의사결정 전에 반드시 확인해야 할 핵심 기준을 매거진 형태로 정리합니다.'}
              </p>
            </div>

            <a
              href={SITE_CONFIG.blogUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-white border border-stone-200 rounded-lg text-xs font-semibold text-stone-700 hover:text-[#142d54] hover:border-stone-300 transition-colors whitespace-nowrap shrink-0 self-start md:self-auto"
            >
              네이버 블로그 바로가기
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </header>

        {/* Static Indexable Category Navigation */}
        <nav
          aria-label="칼럼 카테고리"
          className="flex flex-wrap items-center gap-2 pb-8 border-b border-stone-200 mb-12"
        >
          <a
            href="/columns/"
            className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              !activeCategory
                ? 'bg-[#142d54] text-white'
                : 'bg-white border border-stone-200 text-stone-600 hover:text-stone-900 hover:border-stone-300'
            }`}
          >
            전체 ({COLUMNS.length})
          </a>
          {COLUMN_CATEGORIES.map((cat) => {
            const count = getColumnsByCategorySlug(cat.slug).length;
            const isActive = activeCategory?.slug === cat.slug;
            return (
              <a
                key={cat.slug}
                href={`/columns/category/${cat.slug}/`}
                className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                  isActive
                    ? 'bg-[#142d54] text-white'
                    : 'bg-white border border-stone-200 text-stone-600 hover:text-stone-900 hover:border-stone-300'
                }`}
              >
                {cat.name} ({count})
              </a>
            );
          })}
        </nav>

        {/* Category-specific View */}
        {activeCategory ? (
          <section aria-label={`${activeCategory.name} 칼럼 목록`} className="space-y-8">
            {categoryArticles.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {categoryArticles.map((article) => renderArticleCard(article))}
              </div>
            ) : (
              <div className="bg-white border border-stone-200 rounded-xl p-10 text-center space-y-4">
                <p className="text-base font-serif font-semibold text-stone-900">
                  현재 {activeCategory.name} 카테고리에 발행된 칼럼을 준비 중입니다.
                </p>
                <p className="text-xs sm:text-sm text-stone-600 font-light">
                  전체 세무 칼럼 목록이나 네이버 블로그에서 다른 실무 글을 확인하실 수 있습니다.
                </p>
                <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
                  <a
                    href="/columns/"
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#142d54] text-white text-xs font-semibold rounded-lg hover:bg-[#1f3f70] transition-colors"
                  >
                    전체 칼럼 보기
                  </a>
                  <a
                    href={SITE_CONFIG.blogUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-white border border-stone-300 text-stone-800 text-xs font-semibold rounded-lg hover:bg-stone-100 transition-colors"
                  >
                    네이버 블로그
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>
            )}
          </section>
        ) : (
          <div className="space-y-20">
            {/* ① 대표 칼럼 영역 */}
            {leadFeatured && (
              <section aria-label="대표 칼럼" className="space-y-6">
                <div className="flex items-center justify-between border-b border-stone-200 pb-3">
                  <h2 className="text-lg sm:text-xl font-serif font-bold text-stone-900">
                    대표 칼럼
                  </h2>
                  <span className="font-mono text-[11px] text-stone-500">FEATURED</span>
                </div>

                <article className="bg-white border border-stone-200 rounded-xl overflow-hidden shadow-sm hover:border-stone-300 transition-colors grid grid-cols-1 lg:grid-cols-12 items-stretch">
                  <a
                    href={`/columns/${leadFeatured.slug}/`}
                    className="lg:col-span-6 block aspect-[16/9] lg:aspect-auto lg:h-full bg-stone-100 overflow-hidden"
                  >
                    <img
                      src={leadFeatured.coverImage}
                      alt={leadFeatured.title}
                      className="w-full h-full object-cover"
                    />
                  </a>

                  <div className="lg:col-span-6 p-6 sm:p-8 flex flex-col justify-between">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500 mb-3">
                        <a
                          href={`/columns/category/${leadFeatured.categorySlug}/`}
                          className="font-semibold text-[#142d54] hover:underline"
                        >
                          {leadFeatured.category}
                        </a>
                        <span aria-hidden="true">·</span>
                        <time dateTime={leadFeatured.publishedAt} className="tabular-nums">
                          {leadFeatured.publishedAt}
                        </time>
                        <span aria-hidden="true">·</span>
                        <span>{leadFeatured.author}</span>
                      </div>

                      <h3 className="text-xl sm:text-2xl font-serif font-bold text-stone-900 leading-snug">
                        <a
                          href={`/columns/${leadFeatured.slug}/`}
                          className="hover:text-[#142d54] transition-colors"
                        >
                          {leadFeatured.title}
                        </a>
                      </h3>

                      <p className="mt-4 text-sm text-stone-600 leading-relaxed font-light">
                        {leadFeatured.excerpt}
                      </p>
                    </div>

                    <div className="mt-6 pt-4 border-t border-stone-100 flex items-center justify-between gap-4">
                      <span className="text-xs text-stone-500">
                        읽는 시간 {leadFeatured.readingTime}
                      </span>
                      <a
                        href={`/columns/${leadFeatured.slug}/`}
                        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#142d54] hover:underline"
                      >
                        칼럼 전문 읽기
                        <ArrowRight className="h-4 w-4" />
                      </a>
                    </div>
                  </div>
                </article>

                {secondaryFeatured.length > 0 && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {secondaryFeatured.map((article) => renderArticleCard(article))}
                  </div>
                )}
              </section>
            )}

            {/* ② 최신 칼럼 영역 (더 보기 기능 포함) */}
            <section aria-label="최신 칼럼" className="space-y-6">
              <div className="flex items-center justify-between border-b border-stone-200 pb-3">
                <h2 className="text-lg sm:text-xl font-serif font-bold text-stone-900">
                  최신 칼럼
                </h2>
                <span className="font-mono text-[11px] text-stone-500 tabular-nums">
                  {COLUMNS.length} ARTICLES
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {latestToShow.map((article) => renderArticleCard(article))}
              </div>

              {hasMoreLatest && (
                <div className="pt-2 text-center">
                  <button
                    type="button"
                    onClick={() => setVisibleCount((prev) => prev + 4)}
                    className="inline-flex items-center gap-2 px-6 py-2.5 bg-white border border-stone-300 text-stone-800 text-xs sm:text-sm font-semibold rounded-lg hover:bg-stone-100 transition-colors"
                  >
                    칼럼 더 보기 ({categoryArticles.length - visibleCount}건 남음)
                  </button>
                </div>
              )}
            </section>

            {/* ③ 카테고리별 칼럼 영역 (모든 카테고리·글 정적 HTML 색인 보장) */}
            <section aria-label="카테고리별 칼럼" className="space-y-10">
              <div className="flex items-center justify-between border-b border-stone-200 pb-3">
                <h2 className="text-lg sm:text-xl font-serif font-bold text-stone-900">
                  카테고리별 칼럼
                </h2>
                <span className="font-mono text-[11px] text-stone-500">CATEGORIES</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {COLUMN_CATEGORIES.map((cat) => {
                  const items = getColumnsByCategorySlug(cat.slug);
                  return (
                    <div
                      key={cat.slug}
                      className="bg-white border border-stone-200 rounded-xl p-6 shadow-sm flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-baseline justify-between gap-2 mb-2">
                          <h3 className="text-base sm:text-lg font-serif font-bold text-stone-900">
                            <a
                              href={`/columns/category/${cat.slug}/`}
                              className="hover:text-[#142d54] transition-colors"
                            >
                              {cat.name}
                            </a>
                          </h3>
                          <span className="font-mono text-xs text-stone-400 tabular-nums">
                            {items.length}건
                          </span>
                        </div>
                        <p className="text-xs text-stone-600 leading-relaxed font-light mb-5">
                          {cat.description}
                        </p>

                        {items.length > 0 ? (
                          <ul className="divide-y divide-stone-100 border-t border-stone-100">
                            {items.map((item) => (
                              <li key={item.slug} className="py-3">
                                <a
                                  href={`/columns/${item.slug}/`}
                                  className="block group"
                                >
                                  <p className="text-xs sm:text-sm font-medium text-stone-900 group-hover:text-[#142d54] transition-colors leading-snug">
                                    {item.title}
                                  </p>
                                  <span className="text-[11px] text-stone-400 tabular-nums mt-1 inline-block">
                                    {item.publishedAt}
                                  </span>
                                </a>
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <p className="text-xs text-stone-400 border-t border-stone-100 pt-3">
                            새로운 칼럼을 준비 중입니다.
                          </p>
                        )}
                      </div>

                      <div className="mt-4 pt-3 border-t border-stone-100">
                        <a
                          href={`/columns/category/${cat.slug}/`}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#142d54] hover:underline"
                        >
                          {cat.name} 전체 보기
                          <ArrowRight className="h-3.5 w-3.5" />
                        </a>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
