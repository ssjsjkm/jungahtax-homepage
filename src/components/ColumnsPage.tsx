import React from 'react';
import { ArrowRight } from 'lucide-react';
import { COLUMN_CATEGORIES } from '../data/categories';
import { COLUMNS, getColumnsByCategorySlug } from '../data/columns';
import { CategoryMeta, ColumnArticle } from '../types';

interface ColumnsPageProps {
  activeCategory?: CategoryMeta;
}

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

        <div className="mt-5 pt-4 border-t border-stone-100 flex items-center justify-end">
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
  const articles = activeCategory
    ? getColumnsByCategorySlug(activeCategory.slug)
    : COLUMNS;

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

          <div>
            <h1 className="text-3xl sm:text-4xl font-serif font-bold text-stone-900 tracking-tight">
              {activeCategory ? activeCategory.name : '세무 칼럼'}
            </h1>
            <div className="h-0.5 w-10 bg-stone-800 mt-4" />
            {activeCategory && (
              <p className="mt-4 text-sm sm:text-base text-stone-600 leading-relaxed font-light max-w-2xl">
                {activeCategory.description}
              </p>
            )}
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

        {/* Column List (Newest First) */}
        <section
          aria-label={activeCategory ? `${activeCategory.name} 칼럼 목록` : '전체 칼럼 목록'}
          className="space-y-8"
        >
          {articles.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {articles.map((article) => renderArticleCard(article))}
            </div>
          ) : (
            <div className="bg-white border border-stone-200 rounded-xl p-10 text-center space-y-4">
              <p className="text-base font-serif font-semibold text-stone-900">
                현재 {activeCategory?.name || '해당'} 카테고리에 발행된 칼럼을 준비 중입니다.
              </p>
              <p className="text-xs sm:text-sm text-stone-600 font-light">
                전체 세무 칼럼 목록에서 다른 실무 글을 확인하실 수 있습니다.
              </p>
              <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
                <a
                  href="/columns/"
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#142d54] text-white text-xs font-semibold rounded-lg hover:bg-[#1f3f70] transition-colors"
                >
                  전체 칼럼 보기
                </a>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
