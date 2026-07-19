import React from 'react';
import { MapPin, Phone, ExternalLink } from 'lucide-react';
import { Principle } from '../types';
// @ts-ignore
import heroImage from '../assets/images/tax_office_hero_1783317675059.jpg';

interface HeroProps {
  principles: Principle[];
  onNavigate: (section: string) => void;
  heroTitle?: string;
  heroDescription?: string;
}

export default function Hero({ principles, onNavigate, heroTitle, heroDescription }: HeroProps) {
  const displayTitle = heroTitle || "Plan, Decide, File.";
  const displayDescription = heroDescription || "신고는 결과입니다. 상속, 증여, 양도, 법인세, 소득세까지. 세무회계 정아는 고객이 중요한 결정을 내리기 전에 놓친 사실을 확인하고, 가능한 선택지를 검토하며, 판단의 근거를 설명합니다. 좋은 신고에 앞서 좋은 결정을 돕습니다.";

  return (
    <div className="bg-stone-50">
      
      {/* 1. Hero Header Section */}
      <div className="relative bg-gradient-to-br from-[#0b1b33] via-[#142d54] to-[#1f3f70] text-stone-100 overflow-hidden min-h-[480px] flex items-center">
        {/* Clean background subtle pattern/light effects */}
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(30,58,138,0.3),transparent_50%)]" />

        {/* Hero Content */}
        <div className="relative max-w-4xl mx-auto px-6 sm:px-8 py-20 z-10 w-full text-center sm:text-left">
          
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-sans font-extrabold tracking-tight text-white leading-tight">
            {displayTitle}
          </h1>
          
          <div className="mt-8 max-w-3xl">
            <p className="text-base sm:text-lg lg:text-xl text-stone-200 leading-relaxed font-sans font-normal whitespace-pre-wrap">
              {displayDescription}
            </p>
          </div>
        </div>
      </div>

      {/* 2. 오시는 길 (Naver Map Integration & Location Info) */}
      <div className="max-w-4xl mx-auto px-6 sm:px-8 py-16 sm:py-24">
        <div className="mb-8">
          <h2 className="text-2xl sm:text-3xl font-serif font-semibold text-stone-900 tracking-tight mt-2">
            오시는 길
          </h2>
          <div className="h-0.5 w-10 bg-stone-800 mt-3" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-stretch">
          
          {/* Location details panel */}
          <div className="md:col-span-5 bg-white border border-stone-200 rounded-xl p-6 flex flex-col justify-between">
            <div className="space-y-4">
              <span className="text-[10px] font-bold text-black uppercase tracking-wider block">세무회계 정아 사무실</span>
              <div className="space-y-3">
                <div className="flex gap-2.5 items-start">
                  <MapPin className="h-4 w-4 text-black flex-shrink-0 mt-1" />
                  <div>
                    <p className="text-xs text-black font-semibold">주소</p>
                    <p className="text-xs sm:text-sm font-medium text-black leading-normal mt-0.5">
                      서울시 강남구 테헤란로 151, 902호 (역삼동, 역삼하이츠빌딩)
                    </p>
                  </div>
                </div>
                
                <div className="flex gap-2.5 items-start">
                  <Phone className="h-4 w-4 text-black flex-shrink-0 mt-1" />
                  <div>
                    <p className="text-xs text-black font-semibold">전화번호</p>
                    <p className="text-xs sm:text-sm font-medium text-black mt-0.5">
                      02-501-3017
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-6 border-t border-stone-100 mt-6">
              <a
                href="https://map.naver.com/?query=%EC%84%9C%EC%9A%B8%EC%8B%9C%20%EA%B0%95%EB%82%A8%EA%B5%AC%20%ED%85%8C%ED%97%A4%EB%9E%80%EB%A1%9C%20151"
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-[#03c75a] hover:bg-[#02b350] text-white text-xs font-bold rounded-lg shadow-sm transition-colors text-center"
              >
                네이버 지도에서 보기
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>

          {/* Map display iframe (OpenStreetMap view of Teheran-ro 151, Seoul) */}
          <div className="md:col-span-7 bg-stone-100 border border-stone-200 rounded-xl overflow-hidden min-h-[300px] relative">
            <iframe
              title="세무회계 정아 지도 위치"
              src="https://maps.google.com/maps?q=%EC%84%9C%EC%9A%B8%EC%8B%9C%20%EA%B0%95%EB%82%A8%EA%B5%AC%20%ED%85%8C%ED%97%A4%EB%9E%80%EB%A1%9C%20151%20%EC%97%AD%EC%82%BC%ED%95%98%EC%9D%B4%EC%B8%A0%EB%B9%8C%EB%94%A5&t=&z=17&ie=UTF8&iwloc=&output=embed"
              className="w-full h-full border-0 absolute inset-0"
              allowFullScreen={true}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>

        </div>
      </div>

    </div>
  );
}
