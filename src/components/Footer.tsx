import React from 'react';
import { Phone, MapPin } from 'lucide-react';
// @ts-ignore
import jungaLogo from '../assets/images/junga_logo_1783348935063.jpg';

interface FooterProps {
  onNavigate: (section: string) => void;
}

export default function Footer({ onNavigate }: FooterProps) {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-[#142d54] text-white border-t border-stone-800">
      <div className="max-w-4xl mx-auto px-6 sm:px-8 py-12">
        <div className="flex flex-col gap-4 border-b border-stone-800/80 pb-8">
          
          {/* Inline Left-Aligned Contact Details with White Text */}
          <div className="flex flex-col md:flex-row md:items-center gap-2.5 md:gap-6 text-xs sm:text-sm text-white">
            <span className="text-base font-extrabold text-white tracking-tight cursor-pointer" onClick={() => onNavigate('home')}>
              세무회계 정아
            </span>
            <span className="hidden md:inline text-stone-600">|</span>
            <span className="text-white">전화번호: 02-501-3017</span>
            <span className="hidden md:inline text-stone-600">|</span>
            <span className="text-white">주소: 서울시 강남구 테헤란로 151, 902호 (역삼동, 역삼하이츠빌딩)</span>
          </div>

        </div>

        {/* Footnotes / Legal copyright */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-stone-300">
          <div>
            <p>© {currentYear} 세무회계 정아. All Rights Reserved.</p>
          </div>
        </div>

      </div>
    </footer>
  );
}
