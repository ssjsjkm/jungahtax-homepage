import React from 'react';
import { Mail, Phone, MapPin, Award } from 'lucide-react';
import { Representative as RepresentativeType, Principle } from '../types';
// @ts-ignore
import profileImage from '../assets/images/tax_accountant_profile_1783317689178.jpg';

interface RepresentativeProps {
  representative: RepresentativeType;
  principles: Principle[];
  onNavigate: (section: string) => void;
}

export default function Representative({ representative, principles, onNavigate }: RepresentativeProps) {
  return (
    <div className="bg-stone-50 py-16 sm:py-24">
      <div className="max-w-4xl mx-auto px-6 sm:px-8">
        
        {/* 1. 회사 소개 (About JungAh) Section */}
        <div className="mb-20 space-y-6">
          <div>
            <h2 className="text-2xl sm:text-3xl font-serif font-semibold text-stone-900 tracking-tight mt-2">
              세무회계 정아 소개
            </h2>
            <div className="h-0.5 w-10 bg-stone-800 mt-3" />
          </div>

          <div className="space-y-6 text-stone-600 leading-relaxed text-sm sm:text-base font-light">
            {representative.philosophy.split('\n\n').map((paragraph, idx) => (
              <p key={idx} className="whitespace-pre-wrap">
                {paragraph}
              </p>
            ))}
          </div>
        </div>

        {/* 2. 3가지 원칙 (Principles) Section */}
        <div className="mb-24 space-y-10">
          <div>
            <h2 className="text-2xl sm:text-3xl font-serif font-semibold text-stone-900 tracking-tight mt-2">
              세무회계 정아의 3가지 원칙
            </h2>
            <p className="text-xs sm:text-sm text-stone-500 mt-1.5 font-light">
              세무회계 정아는 아래 3가지 신조에 기반하여 한결같이 고객에게 최선을 다합니다.
            </p>
          </div>

          {/* Vertical Stack List */}
          <div className="space-y-10">
            {principles.map((principle, index) => (
              <div 
                key={index} 
                className="relative pl-8 sm:pl-10 border-l border-stone-200 hover:border-stone-800 transition-colors py-1"
              >
                {/* Bullet Number Indicator */}
                <div className="absolute -left-3.5 top-0 w-7 h-7 rounded-full bg-stone-100 border border-stone-300 text-stone-800 font-mono text-xs font-bold flex items-center justify-center">
                  {index + 1}
                </div>
                
                <h3 className="text-base sm:text-lg font-semibold text-stone-900 tracking-tight mb-2">
                  {principle.title}
                </h3>
                <p className="text-stone-600 leading-relaxed text-xs sm:text-sm font-light">
                  {principle.description}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* 3. 대표 세무사 소개 (Leadership) Section */}
        <div className="border-t border-stone-200 pt-20">
          <div className="mb-12">
            <h2 className="text-2xl sm:text-3xl font-serif font-semibold text-stone-900 tracking-tight mt-2">
              대표 세무사 소개
            </h2>
            <div className="h-0.5 w-10 bg-stone-800 mt-3" />
          </div>

          {/* Content Layout */}
          <div className="space-y-6 max-w-3xl">
            
            {/* Representative details & Career altogether */}
            <div className="space-y-6">
              <div>
                <div className="inline-flex items-center gap-2 bg-[#142d54]/5 text-[#142d54] text-xs font-semibold px-3 py-1.5 rounded-lg mb-4 border border-[#142d54]/10 shadow-sm">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#142d54] animate-pulse" />
                  모든 상담은 대표 세무사가 직접 진행합니다.
                </div>
                <h3 className="text-2xl font-serif font-bold text-stone-900 leading-tight">
                  {representative.name} <span className="text-sm font-normal text-stone-500 font-sans ml-1">{representative.role}</span>
                </h3>
                
                {/* Quote (새로 추가되는 문구) */}
                {representative.quote && (
                  <p className="mt-5 text-[#142d54] font-serif font-semibold text-base sm:text-lg leading-relaxed border-l-4 border-[#142d54] pl-4 whitespace-pre-line">
                    {representative.quote}
                  </p>
                )}
                
                {/* Quick contact */}
                <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-xs text-stone-600">
                  <div className="flex items-center gap-2">
                    <Phone className="h-3.5 w-3.5 text-stone-400 flex-shrink-0" />
                    <span>{representative.phone || "02-501-3017"}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Mail className="h-3.5 w-3.5 text-stone-400 flex-shrink-0" />
                    <span>{representative.email || "ssjsjkm@gmail.com"}</span>
                  </div>
                  <div className="flex items-start gap-2 w-full mt-1">
                    <MapPin className="h-3.5 w-3.5 text-stone-400 flex-shrink-0 mt-0.5" />
                    <span className="leading-normal">{representative.address || "서울시 강남구 테헤란로 151, 902호 (역삼동, 역삼하이츠빌딩)"}</span>
                  </div>
                </div>
              </div>

              {/* Career / Credentials */}
              <div className="bg-white border border-stone-200 rounded-xl p-6 sm:p-8 shadow-sm">
                <h4 className="text-sm font-bold text-stone-800 mb-4 flex items-center gap-2 border-b border-stone-100 pb-2">
                  <Award className="h-4 w-4 text-stone-500" />
                  주요 이력 및 경력
                </h4>
                <ul className="space-y-3.5">
                  {representative.career.map((item, index) => {
                    if (!item || !item.trim()) return null;
                    return (
                      <li key={index} className="flex gap-2.5 items-start">
                        <div className="mt-0.5 p-1 bg-stone-100 rounded text-stone-700">
                          <Award className="h-3 w-3" />
                        </div>
                        <div>
                          <p className="text-stone-850 font-medium text-xs sm:text-sm">{item}</p>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>
            
          </div>
        </div>

      </div>
    </div>
  );
}
