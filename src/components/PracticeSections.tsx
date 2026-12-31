import React from 'react';
import { PracticeCard, SituationItem } from '../types';

interface PracticeSectionsProps {
  situations: SituationItem[];
  practiceCards: PracticeCard[];
  regionsCovered: string[];
  regionsNote?: string;
  propertyTypes?: { title: string; description: string }[];
  propertySummary?: string[];
}

export default function PracticeSections({
  situations,
  practiceCards,
  regionsCovered,
  regionsNote,
  propertyTypes = [],
  propertySummary = [],
}: PracticeSectionsProps) {
  return (
    <section
      id="practice-areas"
      className="bg-stone-50 border-t border-stone-200 py-16 sm:py-24 scroll-mt-20"
    >
      <div className="max-w-4xl mx-auto px-6 sm:px-8 space-y-16">
        <div>
          <h2 className="text-2xl sm:text-3xl font-serif font-semibold text-stone-900 tracking-tight">
            업무분야
          </h2>
          <div className="h-0.5 w-10 bg-stone-800 mt-3" />
        </div>

        {/* 이런 문제를 다룹니다. */}
        <div id="situations" className="scroll-mt-24">
          <h3 className="text-lg sm:text-xl font-serif font-semibold text-stone-900 tracking-tight mb-5">
            이런 문제를 다룹니다.
          </h3>

          <ul className="divide-y divide-stone-200 border-y border-stone-200 bg-white rounded-xl px-6 sm:px-8 shadow-sm">
            {situations.map((item, idx) => (
              <li
                key={idx}
                className="py-5 flex flex-col sm:flex-row sm:items-baseline gap-1.5 sm:gap-8"
              >
                <h4 className="text-sm sm:text-base font-serif font-bold text-[#142d54] sm:w-56 shrink-0">
                  {item.number ? `${item.number}. ` : ''}
                  {item.title}
                </h4>
                <p className="text-xs sm:text-sm text-stone-600 leading-relaxed font-light">
                  {item.description}
                </p>
              </li>
            ))}
          </ul>
        </div>

        {/* 주요 세무 서비스 */}
        <div id="practice" className="scroll-mt-24">
          <h3 className="text-lg sm:text-xl font-serif font-semibold text-stone-900 tracking-tight mb-5">
            주요 세무 서비스
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {practiceCards.map((card) => (
              <div
                key={card.number}
                className={`bg-white border rounded-xl p-6 shadow-sm space-y-2 ${
                  card.core ? 'border-[#142d54]' : 'border-stone-200'
                }`}
              >
                {card.core && <p className="text-xs font-semibold text-[#142d54]">핵심 서비스</p>}
                <div className="flex items-baseline gap-2.5">
                  <span className="font-mono text-xs font-bold text-[#142d54] tabular-nums shrink-0">
                    {card.number}.
                  </span>
                  <h4 className="text-sm sm:text-base font-serif font-bold text-stone-900">
                    {card.href ? (
                      <a href={card.href} className="hover:text-[#142d54] transition-colors">
                        {card.title}
                      </a>
                    ) : (
                      card.title
                    )}
                  </h4>
                </div>
                {card.fee && (
                  <p className="text-xs font-medium text-[#142d54] tabular-nums">
                    {card.fee}
                  </p>
                )}
                {card.tags?.map((tag) => (
                  <p key={tag} className="text-xs sm:text-sm font-medium text-stone-800 leading-relaxed">
                    {tag}
                  </p>
                ))}
                <p className="text-xs sm:text-sm text-stone-600 leading-relaxed font-light">
                  {card.description}
                </p>
                {card.href && (
                  <a
                    href={card.href}
                    className="inline-block pt-1 text-xs sm:text-sm font-semibold text-[#142d54] underline underline-offset-2"
                  >
                    자세히 보기
                  </a>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* 주요 수행 지역 및 취급 부동산 */}
        <div id="areas" className="scroll-mt-24 space-y-5">
          <div className="bg-white border border-stone-200 rounded-xl p-6 sm:p-8 shadow-sm space-y-3">
            <h3 className="text-sm font-bold text-[#142d54]">주요 수행 지역</h3>
            <p className="text-base sm:text-lg font-serif font-semibold text-stone-900 leading-relaxed">
              {regionsCovered.join(' · ')} 등
            </p>
            {regionsNote && (
              <p className="text-xs sm:text-sm text-stone-600 font-light">
                {regionsNote}
              </p>
            )}
          </div>

          {propertySummary.length > 0 ? (
            <div className="bg-white border border-stone-200 rounded-xl p-6 sm:p-8 shadow-sm space-y-3">
              <h3 className="text-sm font-bold text-[#142d54]">주요 취급 부동산</h3>
              <p className="text-base sm:text-lg font-serif font-semibold text-stone-900 leading-relaxed">
                {propertySummary.join(' · ')}
              </p>
            </div>
          ) : (
            propertyTypes.length > 0 && (
              <div className="space-y-4">
                <h3 className="text-sm font-bold text-[#142d54]">주요 취급 부동산</h3>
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
            )
          )}
        </div>
      </div>
    </section>
  );
}
