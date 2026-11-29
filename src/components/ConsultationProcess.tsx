import React from 'react';
import { Mail, Phone } from 'lucide-react';
import { SITE_CONFIG } from '../data/siteConfig';

export default function ConsultationProcess() {
  return (
    <section id="contact" className="bg-stone-50 border-t border-stone-200 py-14 sm:py-16">
      <div className="max-w-4xl mx-auto px-6 sm:px-8">
        <div className="bg-white border border-stone-200 rounded-xl p-6 sm:p-8 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="space-y-2">
            <h2 className="text-lg sm:text-xl font-serif font-bold text-stone-900">
              상담 문의
            </h2>
            <p className="text-xs sm:text-sm text-stone-700 font-normal leading-relaxed">
              부동산의 취득이나 매도, 상속·증여를 앞두고 세금 검토가 필요하신가요?
            </p>
            <p className="text-xs sm:text-sm text-stone-600 font-light leading-relaxed">
              현재 상황과 궁금한 점을 전화 또는 이메일로 알려주시면 상담 방법과 일정을 안내해 드립니다.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <a
              href={SITE_CONFIG.phoneHref}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#142d54] text-white text-xs sm:text-sm font-semibold rounded-lg hover:bg-[#1f3f70] transition-colors whitespace-nowrap shrink-0 tabular-nums"
            >
              <Phone className="h-4 w-4" />
              전화 {SITE_CONFIG.phone}
            </a>
            <a
              href={SITE_CONFIG.emailHref}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-white border border-stone-300 text-stone-800 text-xs sm:text-sm font-semibold rounded-lg hover:bg-stone-100 transition-colors whitespace-nowrap shrink-0"
            >
              <Mail className="h-4 w-4" />
              이메일 문의
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
