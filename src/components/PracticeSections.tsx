import React from 'react';
import { OtherServiceItem, PracticeCard, SituationItem } from '../types';

interface PracticeSectionsProps {
  situations: SituationItem[];
  practiceCards: PracticeCard[];
  regionsCovered: string[];
  regionsNote: string;
  propertyTypes: { title: string; description: string }[];
  otherServices: OtherServiceItem[];
}

export default function PracticeSections({
  situations,
  practiceCards,
  regionsCovered,
  regionsNote,
  propertyTypes,
  otherServices,
}: PracticeSectionsProps) {
  return (
    <>
      {/* ③ 이런 상황에 찾아오십니다 */}
      <section id="situations" className="bg-stone-50 border-t border-stone-200 py-16 sm:py-24">
        <div className="max-w-4xl mx-auto px-6 sm:px-8">
          <div className="mb-10">
            <h2 className="text-2xl sm:text-3xl font-serif font-semibold text-stone-900 tracking-tight">
              이런 상황에 찾아오십니다
            </h2>
            <div className="h-0.5 w-10 bg-stone-800 mt-3" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {situations.map((item, idx) => (
              <div
                key={idx}
                className="bg-white border border-stone-200 rounded-xl p-6 shadow-sm"
              >
                <h3 className="text-sm sm:text-base font-serif font-bold text-[#142d54] mb-2">
                  {item.title}
                </h3>
                <p className="text-xs sm:text-sm text-stone-600 leading-relaxed font-light">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ④ 맡고 있는 일 */}
      <section id="practice" className="bg-stone-50 border-t border-stone-200 py-16 sm:py-24">
        <div className="max-w-4xl mx-auto px-6 sm:px-8">
          <div className="mb-10">
            <h2 className="text-2xl sm:text-3xl font-serif font-semibold text-stone-900 tracking-tight">
              맡고 있는 일
            </h2>
            <div className="h-0.5 w-10 bg-stone-800 mt-3" />
            <p className="text-xs sm:text-sm text-stone-500 mt-3 font-light">
              정비사업 양도세를 중심으로 매도·분양·청산 단계의 핵심 세무를 다룹니다.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5">
            {practiceCards.map((card) => (
              <div
                key={card.number}
                className="bg-white border border-stone-200 rounded-xl p-6 shadow-sm flex flex-col sm:flex-row sm:items-start gap-3 sm:gap-5"
              >
                <span className="font-mono text-xs font-bold text-stone-400 tabular-nums pt-0.5 shrink-0">
                  {card.number}
                </span>
                <div className="space-y-1.5">
                  <h3 className="text-sm sm:text-base font-bold text-stone-900">
                    {card.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-stone-600 leading-relaxed font-light">
                    {card.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ⑤ 맡아온 구역과 부동산 유형 */}
      <section id="areas" className="bg-stone-50 border-t border-stone-200 py-16 sm:py-24">
        <div className="max-w-4xl mx-auto px-6 sm:px-8 space-y-12">
          <div>
            <h2 className="text-2xl sm:text-3xl font-serif font-semibold text-stone-900 tracking-tight">
              맡아온 구역과 부동산 유형
            </h2>
            <div className="h-0.5 w-10 bg-stone-800 mt-3" />
          </div>

          <div className="bg-white border border-stone-200 rounded-xl p-6 sm:p-8 shadow-sm space-y-4">
            <h3 className="text-sm font-bold text-[#142d54]">주요 수행 구역</h3>
            <p className="text-base sm:text-lg font-serif font-semibold text-stone-900 leading-relaxed">
              {regionsCovered.join(' · ')} 등지
            </p>
            <p className="text-xs sm:text-sm text-stone-600 font-light">
              {regionsNote}
            </p>
          </div>

          <div className="space-y-4">
            <h3 className="text-sm font-bold text-[#142d54]">주요 부동산 유형</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {propertyTypes.map((prop, idx) => (
                <div
                  key={idx}
                  className="bg-white border border-stone-200 rounded-xl p-5 shadow-sm"
                >
                  <h4 className="text-sm font-bold text-stone-900 mb-1.5">{prop.title}</h4>
                  <p className="text-xs sm:text-sm text-stone-600 leading-relaxed font-light">
                    {prop.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ⑥ 그 밖에 하는 일 */}
      <section id="other-services" className="bg-stone-50 border-t border-stone-200 py-16 sm:py-24">
        <div className="max-w-4xl mx-auto px-6 sm:px-8">
          <div className="mb-10">
            <h2 className="text-2xl sm:text-3xl font-serif font-semibold text-stone-900 tracking-tight">
              그 밖에 하는 일
            </h2>
            <div className="h-0.5 w-10 bg-stone-800 mt-3" />
          </div>

          <div className="divide-y divide-stone-200 border-y border-stone-200 bg-white rounded-xl px-6 sm:px-8 shadow-sm">
            {otherServices.map((srv, idx) => (
              <div key={idx} className="py-5 flex flex-col sm:flex-row sm:items-baseline gap-2 sm:gap-8">
                <h3 className="text-sm sm:text-base font-bold text-stone-900 sm:w-56 shrink-0">
                  {srv.title}
                </h3>
                <p className="text-xs sm:text-sm text-stone-600 leading-relaxed font-light">
                  {srv.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
