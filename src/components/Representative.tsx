import React from 'react';
import { Mail, Phone, MapPin, Award } from 'lucide-react';
import { Representative as RepresentativeType } from '../types';

interface RepresentativeProps {
  representative: RepresentativeType;
}

export default function Representative({ representative }: RepresentativeProps) {
  return (
    <section id="about" className="bg-stone-50 border-t border-stone-200 py-16 sm:py-24">
      <div className="max-w-4xl mx-auto px-6 sm:px-8">
        <div>
          <div className="mb-10">
            <h2 className="text-2xl sm:text-3xl font-serif font-semibold text-stone-900 tracking-tight">
              세무사 소개
            </h2>
            <div className="h-0.5 w-10 bg-stone-800 mt-3" />
          </div>

          <div className="space-y-6 max-w-3xl">
            <div>
              <h3 className="text-2xl font-serif font-bold text-stone-900 leading-tight">
                {representative.name}{' '}
                <span className="text-sm font-normal text-stone-500 font-sans ml-1">
                  {representative.role}
                </span>
              </h3>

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
      </div>
    </section>
  );
}
