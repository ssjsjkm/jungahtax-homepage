import React from 'react';
import { SITE_CONFIG } from '../data/siteConfig';

export default function Footer() {
  return (
    <footer className="bg-[#142d54] text-white border-t border-stone-800">
      <div className="max-w-4xl mx-auto px-6 sm:px-8 py-12">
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
            <a href="/#practice" className="hover:text-white transition-colors">
              업무분야
            </a>
            <a href="/#about" className="hover:text-white transition-colors">
              세무사 소개
            </a>
            <a href="/#process" className="hover:text-white transition-colors">
              상담 절차
            </a>
            <a href="/columns/" className="hover:text-white transition-colors">
              칼럼
            </a>
            <a
              href={SITE_CONFIG.blogUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-white transition-colors"
            >
              네이버 블로그
            </a>
            <a href="/#location" className="hover:text-white transition-colors">
              오시는 길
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
