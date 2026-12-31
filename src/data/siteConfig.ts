export const SITE_CONFIG = {
  siteName: "세무회계 정아",
  siteUrl: (typeof process !== 'undefined' && process.env?.SITE_URL) || "https://jungahtax.com",
  defaultTitle: "세무회계 정아 | 부동산 상속세·증여세·양도세 김소정 세무사",
  defaultDescription:
    "부동산 상속세 신고와 증여세·양도세 신고 및 자문. 아파트·상가·토지의 상속재산 평가부터 재산 분할 검토, 신고, 세무조사 대응까지 김소정 대표 세무사가 직접 진행합니다. 서울 강남구 역삼동.",
  defaultOgImage: "/images/og-default.jpg",
  representativeName: "김소정",
  representativeRole: "대표 세무사",
  phone: "02-501-3017",
  phoneHref: "tel:02-501-3017",
  email: "sjkim@jungahtax.com",
  emailHref: "mailto:sjkim@jungahtax.com",
  address: "서울시 강남구 테헤란로 151, 902호 (역삼동, 역삼하이츠빌딩)",
  naverMapUrl:
    "https://map.naver.com/?query=%EC%84%9C%EC%9A%B8%EC%8B%9C%20%EA%B0%95%EB%82%A8%EA%B5%AC%20%ED%85%8C%ED%97%A4%EB%9E%80%EB%A1%9C%20151",
  copyrightYear: 2026,

  /**
   * 검색엔진·AI가 읽는 사업체 정보 (구조화 데이터)
   * 네이버 플레이스·구글 비즈니스 프로필에 등록한 표기와 같게 유지하세요.
   */
  business: {
    logo: "/images/logo.png",
    phoneInternational: "+82-2-501-3017",
    streetAddress: "테헤란로 151, 902호 (역삼동, 역삼하이츠빌딩)",
    addressLocality: "강남구",
    addressRegion: "서울특별시",
    postalCode: "06132",
    /** 영업시간: 평일 9시~18시, 주말·공휴일 휴무 */
    openingDays: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
    opens: "09:00",
    closes: "18:00",
    /** 같은 사업체의 외부 프로필 (네이버 블로그, 네이버 플레이스, 구글 비즈니스 프로필) */
    sameAs: [
      "https://blog.naver.com/ksjtaxadv",
      "https://naver.me/5g4f6fhz",
      "https://share.google/zkWa9b2xoYFf5LJRZ",
    ],
  },
};
