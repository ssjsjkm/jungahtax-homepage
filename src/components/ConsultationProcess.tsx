import React from 'react';
import { MessageCircle, Phone } from 'lucide-react';
import { ServiceItem } from '../types';
import { SITE_CONFIG } from '../data/siteConfig';

interface ConsultationProcessProps {
  service: ServiceItem;
}

export default function ConsultationProcess({ service }: ConsultationProcessProps) {
  const steps =
    service.steps && service.steps.length > 0
      ? service.steps
      : service.process
        ? service.process.map((procText, idx) => ({
            title: procText,
            stepLabel: `Step 0${idx + 1}`,
            description: procText,
          }))
        : [];

  return (
    <section id="process" className="bg-stone-50 border-t border-stone-200 py-16 sm:py-24">
      <div className="max-w-4xl mx-auto px-6 sm:px-8 space-y-12">
        <div>
          <h2 className="text-2xl sm:text-3xl font-serif font-semibold text-stone-900 tracking-tight">
            상담 절차
          </h2>
          <div className="h-0.5 w-10 bg-stone-800 mt-3" />
        </div>

        <div className="space-y-8">
          <div>
            <h3 className="font-serif font-bold text-stone-900 text-lg sm:text-xl leading-tight">
              {service.title}
            </h3>
            <p className="text-xs sm:text-sm text-stone-600 leading-relaxed font-light mt-2 max-w-2xl whitespace-pre-wrap">
              {service.description}
            </p>
          </div>

          {steps.length > 0 && (
            <div className="space-y-1.5 pl-1">
              {steps.map((step, stepIdx) => (
                <div key={stepIdx} className="flex gap-4">
                  <div className="flex flex-col items-center flex-shrink-0">
                    <div className="flex items-center justify-center w-7 h-7 text-stone-800 text-lg select-none">
                      {['①', '②', '③', '④', '⑤', '⑥', '⑦', '⑧'][stepIdx] || '①'}
                    </div>
                    {stepIdx < steps.length - 1 && (
                      <div className="w-0.5 flex-grow border-l border-dotted border-stone-400 my-1 min-h-[44px]" />
                    )}
                  </div>

                  <div className="pb-6 last:pb-0 pt-0.5">
                    <h4 className="font-bold text-stone-900 text-xs sm:text-sm">{step.title}</h4>
                    <p className="text-[11px] font-mono italic text-stone-500 mt-0.5">
                      {step.stepLabel}
                    </p>
                    <p className="text-stone-700 text-xs sm:text-sm mt-1.5 leading-relaxed font-light max-w-2xl whitespace-pre-wrap">
                      {step.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Simple consultation link buttons (no form/backend) */}
        <div className="bg-white border border-stone-200 rounded-xl p-6 sm:p-8 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="space-y-1.5">
            <h3 className="text-base sm:text-lg font-serif font-bold text-stone-900">
              내놓기 전, 사전 검토를 원하신다면
            </h3>
            <p className="text-xs sm:text-sm text-stone-600 font-light">
              카카오톡 채널 또는 전화로 현재 상황과 부동산 내역을 알려주시면 상담 일정을 안내해드립니다.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <a
              href={SITE_CONFIG.kakaoChannelUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#142d54] text-white text-xs sm:text-sm font-semibold rounded-lg hover:bg-[#1f3f70] transition-colors whitespace-nowrap shrink-0"
            >
              <MessageCircle className="h-4 w-4" />
              상담 신청
            </a>
            <a
              href={SITE_CONFIG.phoneHref}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-white border border-stone-300 text-stone-800 text-xs sm:text-sm font-semibold rounded-lg hover:bg-stone-100 transition-colors whitespace-nowrap shrink-0 tabular-nums"
            >
              <Phone className="h-4 w-4" />
              전화 {SITE_CONFIG.phone}
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
