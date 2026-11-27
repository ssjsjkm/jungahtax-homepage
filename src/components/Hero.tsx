import React from 'react';
import { MessageCircle, Phone } from 'lucide-react';
import { SITE_CONFIG } from '../data/siteConfig';

interface HeroProps {
  heroTitle?: string;
  heroDescription?: string;
}

export default function Hero({ heroTitle, heroDescription }: HeroProps) {
  const displayTitle =
    heroTitle || '재건축·재개발 부동산,\n내놓기 전에 세금부터 확인하세요.';
  const displayDescription =
    heroDescription || '정비사업 양도세를 중심으로 부동산 양도·상속·증여를 다룹니다.';

  return (
    <section
      aria-label="세무회계 정아 첫 화면"
      className="relative bg-gradient-to-br from-[#0b1b33] via-[#142d54] to-[#1f3f70] text-stone-100 overflow-hidden min-h-[460px] flex items-center"
    >
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(30,58,138,0.3),transparent_50%)]" />

      <div className="relative max-w-4xl mx-auto px-6 sm:px-8 py-20 sm:py-24 z-10 w-full text-left">
        <p className="text-xs sm:text-sm font-medium text-stone-300 tracking-wide mb-4">
          {SITE_CONFIG.siteName} · {SITE_CONFIG.representativeName} {SITE_CONFIG.representativeRole}
        </p>

        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-serif font-bold tracking-tight text-white leading-snug whitespace-pre-line text-balance">
          {displayTitle}
        </h1>

        <p className="mt-6 max-w-2xl text-base sm:text-lg text-stone-200 leading-relaxed font-sans font-normal">
          {displayDescription}
        </p>

        <div className="mt-10 flex flex-wrap items-center gap-3">
          <a
            href={SITE_CONFIG.kakaoChannelUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-6 py-3 bg-white text-[#142d54] text-sm font-semibold rounded-lg hover:bg-stone-100 transition-colors whitespace-nowrap shrink-0"
          >
            <MessageCircle className="h-4 w-4" />
            상담 신청
          </a>
          <a
            href={SITE_CONFIG.phoneHref}
            className="inline-flex items-center gap-2 px-6 py-3 border border-white/35 text-white text-sm font-medium rounded-lg hover:bg-white/10 transition-colors whitespace-nowrap shrink-0 tabular-nums"
          >
            <Phone className="h-4 w-4" />
            전화 {SITE_CONFIG.phone}
          </a>
        </div>
      </div>
    </section>
  );
}
