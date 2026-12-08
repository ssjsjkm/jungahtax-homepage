import React from 'react';
import { ArrowLeft, ArrowRight, Phone } from 'lucide-react';
import { getRelatedColumns } from '../data/columns';
import { SITE_CONFIG } from '../data/siteConfig';
import EmailLink from './EmailLink';
import CalculatorPromo from './CalculatorPromo';

/** 계산기 안내 상자를 보여 줄 칼럼 카테고리 */
const CALCULATOR_PROMO_CATEGORIES = ['reconstruction', 'capital-gains-tax'];
import { ColumnArticle } from '../types';

interface ColumnDetailPageProps {
  article: ColumnArticle;
}

export default function ColumnDetailPage({ article }: ColumnDetailPageProps) {
  const relatedColumns = getRelatedColumns(article, 3);
  const showUpdatedAt = Boolean(article.updatedAt && article.updatedAt !== article.publishedAt);

  return (
    <div className="bg-stone-50 py-16 sm:py-24">
      <div className="max-w-4xl mx-auto px-6 sm:px-8">
        <article>
          {/* 1. 카테고리 및 칼럼 발행일 · 2. 큰 제목 · 3. 한 줄 요약 · 4. 작성자 정보 */}
          <header className="pb-8 mb-12 border-b border-stone-300">
            <div className="flex flex-wrap items-center gap-2 text-sm text-black mb-4">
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
              {showUpdatedAt && (
                <>
                  <span aria-hidden="true">·</span>
                  <time dateTime={article.updatedAt} className="tabular-nums">
                    수정 {article.updatedAt}
                  </time>
                </>
              )}
            </div>

            <h1 className="text-[1.875rem] sm:text-[2.375rem] font-serif font-bold text-black leading-[1.32] tracking-tight text-balance">
              {article.title}
            </h1>

            {article.excerpt && (
              <p className="mt-5 text-base sm:text-[1.125rem] text-black leading-[1.75] font-normal">
                {article.excerpt}
              </p>
            )}

            <div className="mt-6 pt-5 border-t border-stone-200 text-sm text-black font-medium">
              {SITE_CONFIG.siteName} · {article.author}
            </div>
          </header>

          {/* 5. 본문 */}
          <div
            className="magazine-prose max-w-none"
            dangerouslySetInnerHTML={{ __html: article.htmlContent }}
          />

          {article.faqs.length > 0 && (
            <section aria-label="자주 묻는 질문" className="mt-14 pt-8 border-t border-stone-300 space-y-6">
              <h2 className="text-xl sm:text-2xl font-serif font-bold text-black tracking-tight">
                자주 묻는 질문
              </h2>
              <div className="space-y-6">
                {article.faqs.map((faq, idx) => (
                  <div key={idx} className="space-y-2">
                    <h3 className="text-base sm:text-lg font-serif font-semibold text-[#142d54]">
                      Q. {faq.question}
                    </h3>
                    <p className="text-[1.0625rem] text-black leading-[1.9] whitespace-pre-line">
                      {faq.answer}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}

          <p className="mt-14 pt-6 border-t border-stone-200 text-xs text-stone-700 leading-relaxed">
            ※ 본 칼럼은 일반적인 세법 이해를 돕기 위해 작성되었으며, 개별 사안의 사실관계 및 세법 개정 여부에 따라 적용 결과가 달라질 수 있습니다. 구체적인 신고 및 의사결정 전 대표 세무사와의 사전 검토를 권장합니다.
          </p>
        </article>

        {/* 재건축·재개발, 양도소득세 칼럼에는 계산기 안내 */}
        {CALCULATOR_PROMO_CATEGORIES.includes(article.categorySlug) && (
          <CalculatorPromo variant="column" />
        )}

        {/* 6. 관련 칼럼 */}
        {relatedColumns.length > 0 && (
          <section aria-label="관련 칼럼" className="mt-14 pt-10 border-t border-stone-300">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-serif font-bold text-black">관련 칼럼</h2>
              <a
                href="/columns/"
                className="inline-flex items-center gap-1 text-sm font-medium text-[#142d54] hover:underline"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                전체 칼럼 목록
              </a>
            </div>

            <ul className="divide-y divide-stone-200 border-t border-b border-stone-200">
              {relatedColumns.map((rel) => (
                <li key={rel.slug}>
                  <a
                    href={`/columns/${rel.slug}/`}
                    className="py-5 flex items-center justify-between gap-4 group"
                  >
                    <div>
                      <div className="flex items-center gap-2 text-xs text-black mb-1.5">
                        <span className="font-semibold text-[#142d54]">{rel.category}</span>
                        <span aria-hidden="true">·</span>
                        <time dateTime={rel.publishedAt} className="tabular-nums">
                          {rel.publishedAt}
                        </time>
                      </div>
                      <h3 className="text-base sm:text-lg font-serif font-semibold text-black group-hover:text-[#142d54] transition-colors leading-snug">
                        {rel.title}
                      </h3>
                    </div>
                    <ArrowRight className="h-4 w-4 text-[#142d54] shrink-0 transition-transform group-hover:translate-x-0.5" />
                  </a>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* 7. 상담 문의 안내 */}
        <section
          aria-label="상담 문의"
          className="mt-14 pt-10 border-t border-stone-300 flex flex-col sm:flex-row sm:items-center justify-between gap-6"
        >
          <div className="space-y-2">
            <p className="text-xs font-semibold text-[#142d54]">
              {SITE_CONFIG.siteName} · {article.author}
            </p>
            <h2 className="text-xl font-serif font-bold text-black">
              자세한 세금 검토가 필요하신가요?
            </h2>
            <p className="text-sm text-black">{SITE_CONFIG.address}</p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <a
              href={SITE_CONFIG.phoneHref}
              className="inline-flex items-center gap-2 px-5 py-3 bg-[#142d54] text-white text-sm font-semibold rounded-md hover:bg-[#1f3f70] transition-colors whitespace-nowrap shrink-0 tabular-nums"
            >
              <Phone className="h-4 w-4" />
              {SITE_CONFIG.phone}
            </a>
            <EmailLink className="inline-flex items-center gap-2 px-5 py-3 border border-stone-400 text-black text-sm font-medium rounded-md hover:bg-stone-100 transition-colors whitespace-nowrap shrink-0" />
          </div>
        </section>
      </div>
    </div>
  );
}
