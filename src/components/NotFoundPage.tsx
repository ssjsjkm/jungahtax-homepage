import React from 'react';
import { ArrowLeft } from 'lucide-react';

export default function NotFoundPage() {
  return (
    <div className="bg-stone-50 py-24 sm:py-32">
      <div className="max-w-2xl mx-auto px-6 sm:px-8 text-center space-y-6">
        <p className="font-mono text-xs font-semibold text-stone-500 tracking-wider">404 NOT FOUND</p>
        <h1 className="text-2xl sm:text-3xl font-serif font-bold text-stone-900">
          요청하신 페이지를 찾을 수 없습니다.
        </h1>
        <p className="text-sm sm:text-base text-stone-600 font-light">
          주소가 변경되었거나 존재하지 않는 경로입니다. 아래 링크를 통해 홈 또는 세무 칼럼으로 이동하실 수 있습니다.
        </p>
        <div className="pt-4 flex flex-wrap items-center justify-center gap-3">
          <a
            href="/"
            className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-[#142d54] text-white text-sm font-semibold rounded-lg hover:bg-[#1f3f70] transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            홈으로 이동
          </a>
          <a
            href="/columns/"
            className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-white border border-stone-300 text-stone-800 text-sm font-semibold rounded-lg hover:bg-stone-100 transition-colors"
          >
            세무 칼럼 보기
          </a>
        </div>
      </div>
    </div>
  );
}
