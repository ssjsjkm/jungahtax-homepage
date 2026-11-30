import React from 'react';
import { ArrowRight } from 'lucide-react';
import { CALCULATORS } from '../data/calculators';

export default function CalculatorsPage() {
  return (
    <div className="bg-stone-50 py-14 sm:py-20">
      <div className="max-w-5xl mx-auto px-6 sm:px-8">
        <header className="mb-10">
          <nav aria-label="현재 위치" className="text-xs text-stone-500 mb-4 flex items-center gap-2">
            <a href="/" className="hover:text-stone-900 transition-colors">
              홈
            </a>
            <span aria-hidden="true">/</span>
            <span className="text-stone-800 font-medium">세금 계산기</span>
          </nav>
          <h1 className="text-3xl sm:text-4xl font-serif font-bold text-stone-900 tracking-tight">
            세금 계산기
          </h1>
          <div className="h-0.5 w-10 bg-stone-800 mt-4" />
          <p className="mt-4 text-sm sm:text-base text-stone-600 leading-relaxed max-w-2xl">
            김소정 대표 세무사가 실무에서 쓰는 계산 방식을 그대로 옮긴 계산기입니다. 결과와 함께
            단계별 계산 과정을 보여 드립니다.
          </p>
        </header>

        <section aria-label="계산기 목록" className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {CALCULATORS.map((calc) => (
            <article
              key={calc.slug}
              className="bg-white border border-stone-200 rounded-xl p-6 shadow-sm hover:border-stone-300 transition-colors flex flex-col justify-between"
            >
              <div>
                <p className="text-xs font-semibold text-[#142d54] mb-2.5">{calc.basis}</p>
                <h2 className="text-base sm:text-lg font-serif font-bold text-stone-900 leading-snug">
                  <a
                    href={`/calculators/${calc.slug}/`}
                    className="hover:text-[#142d54] transition-colors"
                  >
                    {calc.title}
                  </a>
                </h2>
                <p className="mt-2.5 text-xs sm:text-sm text-stone-600 leading-relaxed">
                  {calc.description}
                </p>
              </div>
              <div className="mt-5 pt-4 border-t border-stone-100 flex items-center justify-end">
                <a
                  href={`/calculators/${calc.slug}/`}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#142d54] hover:underline whitespace-nowrap shrink-0"
                >
                  계산하기
                  <ArrowRight className="h-3.5 w-3.5" />
                </a>
              </div>
            </article>
          ))}
        </section>
      </div>
    </div>
  );
}
