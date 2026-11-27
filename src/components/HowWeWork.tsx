import React from 'react';
import { WorkQuestion } from '../types';

interface HowWeWorkProps {
  questions: WorkQuestion[];
  closing: string;
}

export default function HowWeWork({ questions, closing }: HowWeWorkProps) {
  return (
    <section id="how-we-work" className="bg-stone-50 py-16 sm:py-24">
      <div className="max-w-4xl mx-auto px-6 sm:px-8">
        <div className="mb-12">
          <h2 className="text-2xl sm:text-3xl font-serif font-semibold text-stone-900 tracking-tight">
            어떻게 일하나요
          </h2>
          <div className="h-0.5 w-10 bg-stone-800 mt-3" />
          <p className="mt-5 text-base sm:text-lg font-serif font-medium text-[#142d54]">
            정비사업 양도세는 다섯 가지 질문으로 시작합니다.
          </p>
        </div>

        <ol className="divide-y divide-stone-200 border-y border-stone-200 bg-white rounded-xl px-6 sm:px-8 shadow-sm">
          {questions.map((item) => (
            <li key={item.number} className="py-6 flex flex-col sm:flex-row sm:items-start gap-3 sm:gap-6">
              <span className="font-mono text-xs font-bold text-[#142d54] tracking-wider tabular-nums pt-1 shrink-0">
                {item.number}
              </span>
              <div className="space-y-1.5">
                <h3 className="text-base sm:text-lg font-serif font-bold text-stone-900 leading-snug">
                  {item.question}
                </h3>
                <p className="text-xs sm:text-sm text-stone-600 leading-relaxed font-light">
                  {item.detail}
                </p>
              </div>
            </li>
          ))}
        </ol>

        <p className="mt-8 text-sm sm:text-base font-serif font-semibold text-[#142d54] leading-relaxed">
          {closing}
        </p>
      </div>
    </section>
  );
}
