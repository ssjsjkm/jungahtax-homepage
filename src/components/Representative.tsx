import React from 'react';
import { Mail, Phone, MapPin, Award } from 'lucide-react';
import { Representative as RepresentativeType, Principle } from '../types';

interface RepresentativeProps {
  representative: RepresentativeType;
  principles: Principle[];
}

export default function Representative({ representative, principles }: RepresentativeProps) {
  return (
    <section id="about" className="bg-stone-50 border-t border-stone-200 py-16 sm:py-24">
      <div className="max-w-4xl mx-auto px-6 sm:px-8 space-y-20">
        {/* ⑧ 세무사 소개 (자격, 약력 그대로) */}
        <div>
          <div className="mb-10">
            <h2 className="text-2xl sm:text-3xl font-serif font-semibold text-stone-900 tracking-tight">
              세무사 소개
            </h2>
            <div className="h-0.5 w-10 bg-stone-800 mt-3" />
          </div>

          <div className="space-y-6 max-w-3xl">
            <div>
              <p className="text-xs font-semibold text-[#142d54] mb-3 tracking-wide">
                모든 상담은 대표 세무사가 직접 진행합니다.
              </p>
              <h3 className="text-2xl font-serif font-bold text-stone-900 leading-tight">
                {representative.name}{' '}
                <span className="text-sm font-normal text-stone-500 font-sans ml-1">
                  {representative.role}
                </span>
              </h3>

              {representative.quote && (
                <blockquote className="mt-5 bg-white border border-stone-200 rounded-xl p-5 text-[#142d54] font-serif font-semibold text-base sm:text-lg leading-relaxed whitespace-pre-line">
                  {representative.quote}
                </blockquote>
              )}

              <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-xs text-stone-600">
                <div className="flex items-center gap-2">
                  <Phone className="h-3.5 w-3.5 text-stone-400 flex-shrink-0" />
                  <a
                    href={`tel:${(representative.phone || '02-501-3017').replace(/[^0-9]/g, '')}`}
                    className="hover:text-[#142d54] tabular-nums"
                  >
                    {representative.phone || '02-501-3017'}
                  </a>
                </div>
                <div className="flex items-center gap-2">
                  <Mail className="h-3.5 w-3.5 text-stone-400 flex-shrink-0" />
                  <a
                    href={`mailto:${representative.email || 'sjkim@jungahtax.com'}`}
                    className="hover:text-[#142d54]"
                  >
                    {representative.email || 'sjkim@jungahtax.com'}
                  </a>
                </div>
                <div className="flex items-start gap-2 w-full mt-1">
                  <MapPin className="h-3.5 w-3.5 text-stone-400 flex-shrink-0 mt-0.5" />
                  <span className="leading-normal">
                    {representative.address || '서울시 강남구 테헤란로 151, 902호 (역삼동, 역삼하이츠빌딩)'}
                  </span>
                </div>
              </div>
            </div>

            {/* 주요 이력 및 경력 */}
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
                        <p className="text-stone-800 font-medium text-xs sm:text-sm">{item}</p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        </div>

        {/* 세무회계 정아 소개 및 3가지 원칙 */}
        <div className="border-t border-stone-200 pt-16 space-y-14">
          <div className="space-y-5">
            <h3 className="text-xl sm:text-2xl font-serif font-semibold text-stone-900 tracking-tight">
              세무회계 정아 소개
            </h3>
            <div className="space-y-4 text-stone-600 leading-relaxed text-sm sm:text-base font-light">
              {representative.philosophy.split('\n\n').map((paragraph, idx) => (
                <p key={idx} className="whitespace-pre-wrap">
                  {paragraph}
                </p>
              ))}
            </div>
          </div>

          <div className="space-y-8">
            <div>
              <h3 className="text-xl sm:text-2xl font-serif font-semibold text-stone-900 tracking-tight">
                세무회계 정아의 3가지 원칙
              </h3>
              <p className="text-xs sm:text-sm text-stone-500 mt-1.5 font-light">
                세무회계 정아는 아래 3가지 신조에 기반하여 한결같이 고객에게 최선을 다합니다.
              </p>
            </div>

            <div className="space-y-8">
              {principles.map((principle, index) => (
                <div
                  key={index}
                  className="relative pl-8 sm:pl-10 border-l border-stone-200 hover:border-stone-800 transition-colors py-1"
                >
                  <div className="absolute -left-3.5 top-0 w-7 h-7 rounded-full bg-stone-100 border border-stone-300 text-stone-800 font-mono text-xs font-bold flex items-center justify-center tabular-nums">
                    {index + 1}
                  </div>
                  <h4 className="text-base sm:text-lg font-semibold text-stone-900 tracking-tight mb-2">
                    {principle.title}
                  </h4>
                  <p className="text-stone-600 leading-relaxed text-xs sm:text-sm font-light">
                    {principle.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
