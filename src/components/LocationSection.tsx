import React from 'react';
import { MapPin, Phone, Mail, ExternalLink } from 'lucide-react';
import { SITE_CONFIG } from '../data/siteConfig';

interface LocationSectionProps {
  address?: string;
  phone?: string;
  email?: string;
}

export default function LocationSection({ address, phone, email }: LocationSectionProps) {
  const officeAddress = address || SITE_CONFIG.address;
  const officePhone = phone || SITE_CONFIG.phone;
  const officeEmail = email || SITE_CONFIG.email;

  return (
    <section id="location" className="bg-stone-50 border-t border-stone-200">
      <div className="max-w-4xl mx-auto px-6 sm:px-8 py-16 sm:py-24">
        <div className="mb-8">
          <h2 className="text-2xl sm:text-3xl font-serif font-semibold text-stone-900 tracking-tight">
            오시는 길
          </h2>
          <div className="h-0.5 w-10 bg-stone-800 mt-3" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-stretch">
          <div className="md:col-span-5 bg-white border border-stone-200 rounded-xl p-6 flex flex-col justify-between shadow-sm">
            <div className="space-y-4">
              <span className="text-xs font-bold text-[#142d54] tracking-wide block">
                세무회계 정아 사무실
              </span>
              <div className="space-y-3.5">
                <div className="flex gap-2.5 items-start">
                  <MapPin className="h-4 w-4 text-stone-700 flex-shrink-0 mt-1" />
                  <div>
                    <p className="text-xs text-stone-500 font-semibold">주소</p>
                    <p className="text-xs sm:text-sm font-medium text-stone-900 leading-normal mt-0.5">
                      {officeAddress}
                    </p>
                  </div>
                </div>

                <div className="flex gap-2.5 items-start">
                  <Phone className="h-4 w-4 text-stone-700 flex-shrink-0 mt-1" />
                  <div>
                    <p className="text-xs text-stone-500 font-semibold">전화번호</p>
                    <a
                      href={`tel:${officePhone.replace(/[^0-9]/g, '')}`}
                      className="text-xs sm:text-sm font-medium text-stone-900 hover:text-[#142d54] mt-0.5 inline-block tabular-nums"
                    >
                      {officePhone}
                    </a>
                  </div>
                </div>

                <div className="flex gap-2.5 items-start">
                  <Mail className="h-4 w-4 text-stone-700 flex-shrink-0 mt-1" />
                  <div>
                    <p className="text-xs text-stone-500 font-semibold">이메일</p>
                    <a
                      href={`mailto:${officeEmail}`}
                      className="text-xs sm:text-sm font-medium text-stone-900 hover:text-[#142d54] mt-0.5 inline-block"
                    >
                      {officeEmail}
                    </a>
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-6 border-t border-stone-100 mt-6">
              <a
                href={SITE_CONFIG.naverMapUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-[#03c75a] hover:bg-[#02b350] text-white text-xs font-bold rounded-lg shadow-sm transition-colors text-center"
              >
                네이버 지도에서 보기
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>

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
    </section>
  );
}
