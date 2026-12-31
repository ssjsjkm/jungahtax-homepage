import React from 'react';
import { DEFAULT_WEBSITE_DATA } from '../data/defaultData';
import { SERVICES } from '../data/services';
import { SITE_CONFIG } from '../data/siteConfig';

export default function Footer() {
  return (
    <footer className="bg-[#142d54] text-white border-t border-stone-800">
      <div className="max-w-4xl mx-auto px-6 sm:px-8 py-12">
        {/* 공통 하단 영역: 대표 세무사 · 주요 수행 지역 · 상담 방법 · 연락처 */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-10 gap-y-7 border-b border-white/15 pb-9 mb-8 text-xs sm:text-sm">
          <div>
            <p className="text-[11px] font-semibold text-stone-300 mb-1.5">대표 세무사</p>
            <p className="text-white leading-relaxed">
              {SITE_CONFIG.representativeName} {SITE_CONFIG.representativeRole}
              <span className="block text-stone-200">부동산 상속 · 증여 · 양도 세무</span>
            </p>
            <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
              {SERVICES.map((service) => (
                <a
                  key={service.slug}
                  href={`/services/${service.slug}/`}
                  className="text-stone-200 underline underline-offset-2 hover:text-white"
                >
                  {service.title}
                </a>
              ))}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-semibold text-stone-300 mb-1.5">주요 수행 지역</p>
            <p className="text-white leading-relaxed">{DEFAULT_WEBSITE_DATA.regionsCovered.join(' · ')} 등</p>
          </div>
          <div>
            <p className="text-[11px] font-semibold text-stone-300 mb-1.5">상담 방법</p>
            <p className="text-white leading-relaxed">
              전화나 이메일로 문의해 주시면 상담 방법과 일정을 안내해 드립니다.
            </p>
          </div>
          <div>
            <p className="text-[11px] font-semibold text-stone-300 mb-1.5">연락처</p>
            <p className="text-white leading-relaxed tabular-nums">
              <a href={SITE_CONFIG.phoneHref} className="hover:text-stone-200">
                전화 {SITE_CONFIG.phone}
              </a>
              <a href={SITE_CONFIG.emailHref} className="block hover:text-stone-200">
                이메일 {SITE_CONFIG.email}
              </a>
            </p>
          </div>
        </div>
        <div className="flex flex-col gap-5 border-b border-white/15 pb-8">
          <div className="flex flex-col md:flex-row md:items-center gap-2.5 md:gap-6 text-xs sm:text-sm text-white">
            <a
              href="/"
              className="text-base font-extrabold text-white tracking-tight hover:text-stone-200 transition-colors"
            >
              {SITE_CONFIG.siteName}
            </a>
            <span className="hidden md:inline text-white/30" aria-hidden="true">
              |
            </span>
            <a href={SITE_CONFIG.phoneHref} className="text-stone-100 hover:text-white tabular-nums">
              전화번호: {SITE_CONFIG.phone}
            </a>
            <span className="hidden md:inline text-white/30" aria-hidden="true">
              |
            </span>
            <span className="text-stone-100">주소: {SITE_CONFIG.address}</span>
          </div>

          <nav aria-label="푸터 메뉴" className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-stone-300">
            <a href="/" className="hover:text-white transition-colors">
              홈
            </a>
            <a href="/#practice-areas" className="hover:text-white transition-colors">
              업무분야
            </a>
            <a href="/#contact" className="hover:text-white transition-colors">
              상담문의
            </a>
            <a href="/#about" className="hover:text-white transition-colors">
              세무사소개
            </a>
            <a href="/#location" className="hover:text-white transition-colors">
              오시는 길
            </a>
            <a href="/columns/" className="hover:text-white transition-colors">
              칼럼
            </a>
            <a href="/calculators/" className="hover:text-white transition-colors">
              계산기
            </a>
          </nav>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-stone-300">
          <p>© {SITE_CONFIG.copyrightYear} {SITE_CONFIG.siteName}. All Rights Reserved.</p>
          <p>대표 세무사 {SITE_CONFIG.representativeName} · {SITE_CONFIG.email}</p>
        </div>
      </div>
    </footer>
  );
}
