import React from 'react';
import { ArrowLeft, ExternalLink, MessageCircle, Phone } from 'lucide-react';
import { getRelatedColumns } from '../data/columns';
import { SITE_CONFIG } from '../data/siteConfig';
import { ColumnArticle } from '../types';

interface ColumnDetailPageProps {
  article: ColumnArticle;
}

export default function ColumnDetailPage({ article }: ColumnDetailPageProps) {
  const relatedColumns = getRelatedColumns(article, 3);
  const showUpdatedAt = Boolean(article.updatedAt && article.updatedAt !== article.publishedAt);

  return (
    <div className="bg-stone-50 py-14 sm:py-20">
      <div className="max-w-3xl mx-auto px-6 sm:px-8">
        {/* Breadcrumb */}
        <nav
          aria-label="현재 위치"
          className="text-xs text-stone-500 mb-8 flex flex-wrap items-center gap-2"
        >
          <a href="/" className="hover:text-stone-900 transition-colors">
            홈
          </a>
          <span aria-hidden="true">/</span>
          <a href="/columns/" className="hover:text-stone-900 transition-colors">
            세무 칼럼
          </a>
          <span aria-hidden="true">/</span>
          <a
            href={`/columns/category/${article.categorySlug}/`}
            className="hover:text-stone-900 transition-colors"
          >
            {article.category}
          </a>
          <span aria-hidden="true">/</span>
          <span className="text-stone-800 font-medium truncate max-w-[220px] sm:max-w-sm">
            {article.title}
          </span>
        </nav>

        <article>
          {/* Article Header */}
          <header className="mb-10 pb-8 border-b border-stone-200">
            <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500 mb-3">
              <a
                href={`/columns/category/${article.categorySlug}/`}
                className="font-semibold text-[#142d54] hover:underline"
              >
                {article.category}
              </a>
              <span aria-hidden="true">·</span>
              <span>{article.author}</span>
              <span aria-hidden="true">·</span>
              <time dateTime={article.publishedAt} className="tabular-nums">
                발행 {article.publishedAt}
              </time>
              {showUpdatedAt && (
                <>
                  <span aria-hidden="true">·</span>
                  <time dateTime={article.updatedAt} className="tabular-nums">
                    수정 {article.updatedAt}
                  </time>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span>읽는 시간 {article.readingTime}</span>
            </div>

            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-serif font-bold text-stone-900 leading-tight tracking-tight text-balance">
              {article.title}
            </h1>

            <p className="mt-5 text-sm sm:text-base text-stone-700 leading-relaxed bg-white border border-stone-200 rounded-xl p-5 font-normal">
              {article.excerpt}
            </p>

            {article.coverImage && (
              <figure className="mt-8">
                <div className="aspect-[16/9] rounded-xl overflow-hidden border border-stone-200 bg-stone-100">
                  <img
                    src={article.coverImage}
                    alt={article.title}
                    className="w-full h-full object-cover"
                  />
                </div>
              </figure>
            )}
          </header>

          {/* Key Takeaways */}
          {article.keyTakeaways.length > 0 && (
            <section
              aria-label="핵심 요약"
              className="mb-10 bg-white border border-stone-200 rounded-xl p-6 sm:p-7 shadow-sm space-y-3"
            >
              <h2 className="text-sm sm:text-base font-serif font-bold text-[#142d54]">
                핵심 정리
              </h2>
              <ul className="space-y-2 text-xs sm:text-sm text-stone-700 leading-relaxed">
                {article.keyTakeaways.map((point, idx) => (
                  <li key={idx} className="flex gap-2.5 items-start">
                    <span className="font-mono text-xs font-bold text-[#142d54] mt-0.5 tabular-nums">
                      0{idx + 1}
                    </span>
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* Rendered Markdown Body */}
          <div
            className="magazine-prose max-w-none"
            dangerouslySetInnerHTML={{ __html: article.htmlContent }}
          />

          {/* Structured FAQ Area (when present in Markdown) */}
          {article.faqs.length > 0 && (
            <section aria-label="자주 묻는 질문" className="mt-12 pt-10 border-t border-stone-200 space-y-6">
              <h2 className="text-xl sm:text-2xl font-serif font-bold text-stone-900 tracking-tight">
                자주 묻는 질문 (FAQ)
              </h2>
              <div className="space-y-4">
                {article.faqs.map((faq, idx) => (
                  <div
                    key={idx}
                    className="bg-white border border-stone-200 rounded-xl p-6 shadow-sm space-y-2"
                  >
                    <h3 className="text-sm sm:text-base font-serif font-bold text-[#142d54]">
                      Q. {faq.question}
                    </h3>
                    <p className="text-xs sm:text-sm text-stone-700 leading-relaxed font-light whitespace-pre-line">
                      {faq.answer}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Tags & Disclaimer */}
          <footer className="mt-12 pt-8 border-t border-stone-200 space-y-5">
            {article.tags.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500">
                <span className="font-semibold text-stone-700">키워드</span>
                <span aria-hidden="true">·</span>
                <span>{article.tags.join(' · ')}</span>
              </div>
            )}

            <p className="text-xs text-stone-500 leading-relaxed">
              ※ 본 칼럼은 일반적인 세법 이해를 돕기 위해 작성되었으며, 개별 사안의 사실관계 및 세법 개정 여부에 따라 적용 결과가 달라질 수 있습니다. 구체적인 신고 및 의사결정 전 대표 세무사와의 사전 검토를 권장합니다.
            </p>

            {article.originalUrl && (
              <div>
                <a
                  href={article.originalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-600 hover:text-[#142d54] underline underline-offset-4"
                >
                  네이버 블로그 원문 참고하기
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            )}
          </footer>
        </article>

        {/* Consultation CTA */}
        <section
          aria-label="상담 문의"
          className="mt-12 bg-[#142d54] text-white rounded-xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6"
        >
          <div className="space-y-2">
            <p className="text-xs font-medium text-stone-300">
              {SITE_CONFIG.siteName} · {article.author}
            </p>
            <h2 className="text-lg sm:text-xl font-serif font-bold text-white">
              내놓기 전, 세금부터 함께 검토해 드립니다.
            </h2>
            <p className="text-xs text-stone-200 font-light">
              {SITE_CONFIG.address}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <a
              href={SITE_CONFIG.kakaoChannelUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-white text-[#142d54] text-xs sm:text-sm font-semibold rounded-lg hover:bg-stone-100 transition-colors whitespace-nowrap shrink-0"
            >
              <MessageCircle className="h-4 w-4" />
              상담 신청
            </a>
            <a
              href={SITE_CONFIG.phoneHref}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 border border-white/35 text-white text-xs sm:text-sm font-medium rounded-lg hover:bg-white/10 transition-colors whitespace-nowrap shrink-0 tabular-nums"
            >
              <Phone className="h-4 w-4" />
              {SITE_CONFIG.phone}
            </a>
          </div>
        </section>

        {/* Related Columns */}
        <section aria-label="관련 칼럼" className="mt-14 pt-10 border-t border-stone-200">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-serif font-bold text-stone-900">관련 칼럼</h2>
            <a
              href="/columns/"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#142d54] hover:underline"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              전체 칼럼 목록
            </a>
          </div>

          <div className="grid grid-cols-1 gap-4">
            {relatedColumns.map((rel) => (
              <a
                key={rel.slug}
                href={`/columns/${rel.slug}/`}
                className="bg-white border border-stone-200 rounded-xl overflow-hidden hover:border-stone-300 transition-colors grid grid-cols-1 sm:grid-cols-12 items-center"
              >
                <div className="sm:col-span-4 aspect-[16/9] bg-stone-100 overflow-hidden">
                  <img
                    src={rel.coverImage}
                    alt={rel.title}
                    loading="lazy"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="sm:col-span-8 p-5">
                  <div className="flex items-center gap-2 text-xs text-stone-500 mb-1.5">
                    <span className="font-semibold text-[#142d54]">{rel.category}</span>
                    <span aria-hidden="true">·</span>
                    <time dateTime={rel.publishedAt} className="tabular-nums">
                      {rel.publishedAt}
                    </time>
                  </div>
                  <h3 className="text-sm sm:text-base font-serif font-bold text-stone-900">
                    {rel.title}
                  </h3>
                </div>
              </a>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
