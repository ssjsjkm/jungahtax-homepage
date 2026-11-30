import React, { useState } from 'react';
import { Check, Mail } from 'lucide-react';
import { SITE_CONFIG } from '../data/siteConfig';

interface EmailLinkProps {
  className?: string;
  label?: string;
}

/**
 * 이메일 문의 버튼.
 * 메일 프로그램이 설정되지 않은 PC에서는 mailto 링크가 아무 반응이 없으므로,
 * 누르면 주소를 복사하고 버튼에 주소를 보여 줍니다. (메일 앱이 있으면 함께 열립니다)
 */
export default function EmailLink({ className, label = '이메일 문의' }: EmailLinkProps) {
  const [copied, setCopied] = useState(false);

  const handleClick = () => {
    try {
      navigator.clipboard?.writeText(SITE_CONFIG.email).then(
        () => {
          setCopied(true);
          window.setTimeout(() => setCopied(false), 4000);
        },
        () => undefined,
      );
    } catch {
      // 복사를 지원하지 않는 환경에서는 mailto 동작만 유지
    }
  };

  return (
    <a
      href={SITE_CONFIG.emailHref}
      onClick={handleClick}
      title={SITE_CONFIG.email}
      className={className}
    >
      {copied ? <Check className="h-4 w-4" /> : <Mail className="h-4 w-4" />}
      <span aria-live="polite">
        {copied ? `주소 복사됨 · ${SITE_CONFIG.email}` : `${label} · ${SITE_CONFIG.email}`}
      </span>
    </a>
  );
}
