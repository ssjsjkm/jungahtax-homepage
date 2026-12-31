import React from 'react';
import { ArrowRight, Calculator } from 'lucide-react';
import { CALCULATORS } from '../data/calculators';

interface Props {
  /** home: 메인 화면의 띠, column: 칼럼 본문 아래 안내 상자 */
  variant: 'home' | 'column';
}

/** 재건축·재개발 양도세 계산기 바로가기 */
export default function CalculatorPromo({ variant }: Props) {
  const calc =
    CALCULATORS.find((item) => item.slug === 'reconstruction-capital-gains-tax') || CALCULATORS[0];
  const href = `/calculators/${calc.slug}/`;

  if (variant === 'home') {
    const listHref = '/calculators/';
    return (
      <section aria-label="세금 계산기" className="bg-white border-b border-stone-200">
        <div className="max-w-4xl mx-auto px-6 sm:px-8 py-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5">
          <div className="flex items-start gap-4">
            <span className="hidden sm:flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#eef2f6] text-[#142d54]">
              <Calculator className="h-5 w-5" />
            </span>
            <div>
              <p className="text-xs font-semibold text-[#142d54] mb-1">세금 계산기</p>
              <h2 className="text-lg sm:text-xl font-serif font-bold text-stone-900">
                <a href={listHref} className="hover:text-[#142d54] transition-colors">
                  상속세 · 증여세 · 양도세 · 취득세 계산기
                </a>
              </h2>
              <p className="mt-1.5 text-sm text-stone-600 leading-relaxed">
                무엇이 과세되고 어떤 공제와 감면이 적용되는지, 질문에 답하면서 계산 과정과 함께
                확인해 보세요.
              </p>
            </div>
          </div>
          <a
            href={listHref}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 bg-[#142d54] text-white text-sm font-semibold rounded-lg hover:bg-[#1f3f70] transition-colors whitespace-nowrap shrink-0"
          >
            계산해 보기
            <ArrowRight className="h-4 w-4" />
          </a>
        </div>
      </section>
    );
  }

  return (
    <aside
      aria-label="관련 계산기"
      className="mt-10 rounded-xl border border-[#d5dde8] bg-[#eef2f6] px-6 py-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
    >
      <div>
        <p className="text-xs font-semibold text-[#142d54] mb-1">세금 계산기</p>
        <p className="text-base font-serif font-bold text-stone-900">
          <a href={href} className="hover:text-[#142d54] transition-colors">
            {calc.title}
          </a>
        </p>
        <p className="mt-1 text-sm text-stone-700 leading-relaxed">
          내 경우의 양도세를 직접 계산해 볼 수 있습니다.
        </p>
      </div>
      <a
        href={href}
        className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#142d54] text-white text-sm font-semibold rounded-lg hover:bg-[#1f3f70] transition-colors whitespace-nowrap shrink-0"
      >
        계산해 보기
        <ArrowRight className="h-4 w-4" />
      </a>
    </aside>
  );
}
