import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';

interface NavbarProps {
  currentPath: string;
}

export default function Navbar({ currentPath }: NavbarProps) {
  const [isOpen, setIsOpen] = useState(false);

  const isColumnsActive = currentPath.startsWith('/columns');
  const isCalculatorsActive = currentPath.startsWith('/calculators');

  const menuItems = [
    { id: 'home', label: '홈', href: '/', active: currentPath === '/' },
    {
      id: 'practice-areas',
      label: '업무분야',
      href: '/#practice-areas',
      active: currentPath.startsWith('/services'),
    },
    { id: 'contact', label: '상담문의', href: '/#contact', active: false },
    { id: 'about', label: '세무사소개', href: '/#about', active: false },
    { id: 'columns', label: '칼럼', href: '/columns/', active: isColumnsActive },
    { id: 'calculators', label: '계산기', href: '/calculators/', active: isCalculatorsActive },
  ];

  return (
    <header className="sticky top-0 z-50 bg-stone-50/95 backdrop-blur-md border-b border-stone-200">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-6 h-20">
          <a
            href="/"
            className="text-base sm:text-lg font-sans font-extrabold text-[#142d54] tracking-tight leading-none whitespace-nowrap shrink-0"
          >
            세무회계 정아
          </a>

          <nav aria-label="주 메뉴" className="hidden md:flex items-center space-x-1 lg:space-x-2">
            {menuItems.map((item) => (
              <a
                key={item.id}
                href={item.href}
                id={`nav-${item.id}`}
                className={`inline-flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors duration-200 whitespace-nowrap shrink-0 ${
                  item.active
                    ? 'text-[#142d54] bg-stone-200/70 font-semibold'
                    : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100'
                }`}
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center md:hidden">
            <button
              type="button"
              onClick={() => setIsOpen(!isOpen)}
              className="p-2 rounded-md text-stone-600 hover:text-stone-900 hover:bg-stone-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#142d54]"
              aria-expanded={isOpen}
              aria-label="메뉴 열기"
              id="mobile-menu-toggle"
            >
              {isOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>
      </div>

      {isOpen && (
        <nav aria-label="모바일 메뉴" className="md:hidden bg-stone-50 border-b border-stone-200">
          <div className="px-4 pt-2 pb-4 space-y-1">
            {menuItems.map((item) => (
              <a
                key={item.id}
                href={item.href}
                onClick={() => setIsOpen(false)}
                className={`block w-full text-left px-4 py-3 rounded-md text-base font-medium transition-colors ${
                  item.active
                    ? 'text-[#142d54] bg-stone-200/70 font-semibold'
                    : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100'
                }`}
              >
                {item.label}
              </a>
            ))}
          </div>
        </nav>
      )}
    </header>
  );
}
