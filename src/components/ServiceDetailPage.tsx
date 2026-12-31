import React from 'react';
import { ArrowRight } from 'lucide-react';
import { CALCULATORS } from '../data/calculators';
import { COLUMN_CATEGORIES } from '../data/categories';
import { COLUMNS } from '../data/columns';
import { DEFAULT_WEBSITE_DATA } from '../data/defaultData';
import { ServicePage } from '../data/services';
import { SITE_CONFIG } from '../data/siteConfig';
import ConsultationProcess from './ConsultationProcess';

interface Props {
  service: ServicePage;
}

export default function ServiceDetailPage({ service }: Props) {
  const calculators = service.calculators
    .map((slug) => CALCULATORS.find((item) => item.slug === slug))
    .filter((item): item is (typeof CALCULATORS)[number] => Boolean(item));
  const columns = COLUMNS.filter((column) => service.columnCategories.includes(column.categorySlug)).slice(0, 4);
  const categories = COLUMN_CATEGORIES.filter((category) => service.columnCategories.includes(category.slug));

  return (
    <>
      <div className="bg-stone-50 py-14 sm:py-20">
        <div className="max-w-4xl mx-auto px-6 sm:px-8">
          <header className="mb-12">
            <nav aria-label="현재 위치" className="text-xs text-stone-500 mb-4 flex items-center gap-2">
              <a href="/" className="hover:text-stone-900 transition-colors">
                홈
              </a>
              <span aria-hidden="true">/</span>
              <a href="/#practice-areas" className="hover:text-stone-900 transition-colors">
                업무분야
              </a>
              <span aria-hidden="true">/</span>
              <span className="text-stone-800 font-medium">{service.title}</span>
            </nav>
            <p className="text-xs font-semibold text-[#142d54] mb-2">핵심 서비스 {service.number}</p>
            <h1 className="text-3xl sm:text-4xl font-serif font-bold text-stone-900 tracking-tight">
              {service.title}
            </h1>
            <div className="h-0.5 w-10 bg-stone-800 mt-4" />
            <div className="mt-5 space-y-2 max-w-2xl">
              {service.intro.map((line) => (
                <p key={line} className="text-sm sm:text-base text-stone-700 leading-relaxed">
                  {line}
                </p>
              ))}
            </div>
            <ul className="mt-5 flex flex-wrap gap-2">
              {service.topics.map((topic) => (
                <li
                  key={topic}
                  className="rounded-md bg-[#eef2f6] px-3 py-1.5 text-xs font-semibold text-[#142d54]"
                >
                  {topic}
                </li>
              ))}
            </ul>
          </header>

          <div className="space-y-14">
            <section aria-labelledby="scope">
              <h2 id="scope" className="text-xl sm:text-2xl font-serif font-semibold text-stone-900 tracking-tight mb-5">
                업무 범위
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                {service.scope.map((item, index) => (
                  <div key={item.title} className="bg-white border border-stone-200 rounded-xl p-6 shadow-sm">
                    <h3 className="text-sm sm:text-base font-serif font-bold text-stone-900">
                      <span className="mr-2 font-mono text-xs font-bold text-[#142d54] tabular-nums">
                        {String(index + 1).padStart(2, '0')}.
                      </span>
                      {item.title}
                    </h3>
                    <p className="mt-2 text-xs sm:text-sm text-stone-600 leading-relaxed">{item.description}</p>
                  </div>
                ))}
              </div>
            </section>

            <section aria-labelledby="audience">
              <h2 id="audience" className="text-xl sm:text-2xl font-serif font-semibold text-stone-900 tracking-tight mb-5">
                이런 분이 찾습니다
              </h2>
              <ul className="divide-y divide-stone-200 border-y border-stone-200 bg-white rounded-xl px-6 sm:px-8 shadow-sm">
                {service.audience.map((item) => (
                  <li key={item} className="py-4 text-sm text-stone-800 leading-relaxed">
                    {item}
                  </li>
                ))}
              </ul>
              <div className="mt-5 bg-white border border-stone-200 rounded-xl p-6 sm:p-8 shadow-sm space-y-3">
                <h3 className="text-sm font-bold text-[#142d54]">{service.typesHeading}</h3>
                <p className="text-base sm:text-lg font-serif font-semibold text-stone-900 leading-relaxed">
                  {service.types.join(' · ')}
                </p>
              </div>
            </section>

            <section aria-labelledby="process">
              <h2 id="process" className="text-xl sm:text-2xl font-serif font-semibold text-stone-900 tracking-tight mb-5">
                진행 순서
              </h2>
              <ol className="space-y-3">
                {service.process.map((step, index) => (
                  <li
                    key={step.title}
                    className="bg-white border border-stone-200 rounded-xl px-6 py-4 shadow-sm flex flex-col sm:flex-row sm:items-baseline gap-1.5 sm:gap-6"
                  >
                    <span className="text-sm font-serif font-bold text-[#142d54] sm:w-44 shrink-0">
                      {index + 1}. {step.title}
                    </span>
                    <span className="text-xs sm:text-sm text-stone-600 leading-relaxed">{step.description}</span>
                  </li>
                ))}
              </ol>
            </section>

            <section aria-labelledby="faq" className="magazine-prose max-w-none">
              <h2 id="faq">자주 묻는 질문</h2>
              {service.faq.map((item) => (
                <React.Fragment key={item.question}>
                  <h3>{item.question}</h3>
                  <p>{item.answer}</p>
                </React.Fragment>
              ))}
            </section>

            {calculators.length > 0 && (
              <section aria-labelledby="calculators">
                <h2 id="calculators" className="text-xl sm:text-2xl font-serif font-semibold text-stone-900 tracking-tight mb-5">
                  직접 계산해 보기
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {calculators.map((calc) => (
                    <a
                      key={calc.slug}
                      href={`/calculators/${calc.slug}/`}
                      className="group bg-white border border-stone-200 rounded-xl p-5 shadow-sm hover:border-[#142d54] transition-colors"
                    >
                      <p className="text-sm sm:text-base font-serif font-bold text-stone-900 flex items-center justify-between gap-3">
                        {calc.title}
                        <ArrowRight className="h-4 w-4 shrink-0 text-[#142d54]" />
                      </p>
                      <p className="mt-1.5 text-xs text-stone-600 leading-relaxed">{calc.description}</p>
                    </a>
                  ))}
                </div>
              </section>
            )}

            {(columns.length > 0 || categories.length > 0) && (
              <section aria-labelledby="columns">
                <h2 id="columns" className="text-xl sm:text-2xl font-serif font-semibold text-stone-900 tracking-tight mb-5">
                  관련 칼럼
                </h2>
                {columns.length > 0 && (
                  <ul className="divide-y divide-stone-200 border-y border-stone-200 bg-white rounded-xl px-6 sm:px-8 shadow-sm mb-4">
                    {columns.map((column) => (
                      <li key={column.slug} className="py-4">
                        <a
                          href={`/columns/${column.slug}/`}
                          className="text-sm sm:text-base font-serif font-bold text-stone-900 hover:text-[#142d54] transition-colors"
                        >
                          {column.title}
                        </a>
                        <p className="mt-1 text-xs text-stone-500">
                          {column.category} · {column.publishedAt}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
                <p className="flex flex-wrap gap-x-5 gap-y-2 text-xs sm:text-sm">
                  {categories.map((category) => (
                    <a
                      key={category.slug}
                      href={`/columns/category/${category.slug}/`}
                      className="font-semibold text-[#142d54] underline underline-offset-2"
                    >
                      {category.name} 칼럼 모아 보기
                    </a>
                  ))}
                </p>
              </section>
            )}

            <section aria-labelledby="who" className="bg-white border border-stone-200 rounded-xl p-6 sm:p-8 shadow-sm space-y-4">
              <h2 id="who" className="text-sm font-bold text-[#142d54]">
                담당 세무사와 주요 수행 지역
              </h2>
              <p className="text-sm text-stone-800 leading-relaxed">
                {SITE_CONFIG.siteName} {SITE_CONFIG.representativeName} {SITE_CONFIG.representativeRole}가
                상담부터 신고까지 직접 진행합니다.{' '}
                <a href="/#about" className="font-semibold text-[#142d54] underline underline-offset-2">
                  세무사 소개
                </a>
              </p>
              <p className="text-base sm:text-lg font-serif font-semibold text-stone-900 leading-relaxed">
                {DEFAULT_WEBSITE_DATA.regionsCovered.join(' · ')} 등
              </p>
            </section>
          </div>
        </div>
      </div>
      <ConsultationProcess />
    </>
  );
}
