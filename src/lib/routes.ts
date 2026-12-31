import { COLUMN_CATEGORIES, getCategoryBySlug } from '../data/categories';
import { CALCULATORS, getCalculatorBySlug } from '../data/calculators';
import { RECONSTRUCTION_CGT_FAQ } from '../data/reconstructionCgtFaq';
import { COLUMNS, getColumnBySlug, getColumnsByCategorySlug } from '../data/columns';
import { DEFAULT_WEBSITE_DATA } from '../data/defaultData';
import { getServiceBySlug, SERVICES } from '../data/services';
import { SITE_CONFIG } from '../data/siteConfig';
import { PageRoute } from '../types';

function normalizePathname(rawUrl: string): string {
  const withoutOrigin = rawUrl.replace(/^https?:\/\/[^/]+/i, '');
  const withoutHash = withoutOrigin.split('#')[0];
  const withoutQuery = withoutHash.split('?')[0] || '/';
  const cleaned = withoutQuery.replace(/\/index\.html$/i, '/');
  if (cleaned === '' || cleaned === '/') return '/';
  return cleaned.endsWith('/') ? cleaned : `${cleaned}/`;
}

export function resolveRoute(rawUrl: string): PageRoute {
  const pathname = normalizePathname(rawUrl);

  if (pathname === '/') {
    return { type: 'home', pathname: '/' };
  }

  if (pathname === '/columns/') {
    return { type: 'columns', pathname: '/columns/' };
  }

  if (pathname === '/calculators/') {
    return { type: 'calculators', pathname: '/calculators/' };
  }

  if (pathname.startsWith('/calculators/')) {
    const calcSlug = pathname.slice('/calculators/'.length, -1);
    const calculator = calcSlug && !calcSlug.includes('/') ? getCalculatorBySlug(calcSlug) : undefined;
    if (calculator) {
      return {
        type: 'calculator-detail',
        pathname: `/calculators/${calculator.slug}/`,
        calculator,
      };
    }
    return { type: 'not-found', pathname };
  }

  if (pathname.startsWith('/services/')) {
    const serviceSlug = pathname.slice('/services/'.length, -1);
    const service = serviceSlug && !serviceSlug.includes('/') ? getServiceBySlug(serviceSlug) : undefined;
    if (service) {
      return { type: 'service-detail', pathname: `/services/${service.slug}/`, service };
    }
    return { type: 'not-found', pathname };
  }

  if (pathname.startsWith('/columns/category/')) {
    const catSlug = pathname.slice('/columns/category/'.length, -1);
    if (catSlug && !catSlug.includes('/')) {
      const category = getCategoryBySlug(catSlug);
      if (category) {
        return {
          type: 'columns-category',
          pathname: `/columns/category/${category.slug}/`,
          category,
        };
      }
    }
    return { type: 'not-found', pathname };
  }

  if (pathname.startsWith('/columns/')) {
    const slugPart = pathname.slice('/columns/'.length, -1);
    if (slugPart && !slugPart.includes('/')) {
      let decodedSlug = slugPart;
      try {
        decodedSlug = decodeURIComponent(slugPart);
      } catch {
        decodedSlug = slugPart;
      }
      const article = getColumnBySlug(decodedSlug);
      if (article) {
        return {
          type: 'column-detail',
          pathname: `/columns/${article.slug}/`,
          article,
        };
      }
    }
  }

  return { type: 'not-found', pathname };
}

export function getAllStaticRoutes(): string[] {
  return [
    '/',
    ...SERVICES.map((service) => `/services/${service.slug}/`),
    '/columns/',
    ...COLUMN_CATEGORIES.map((cat) => `/columns/category/${cat.slug}/`),
    ...COLUMNS.map((col) => `/columns/${col.slug}/`),
    '/calculators/',
    ...CALCULATORS.map((calc) => `/calculators/${calc.slug}/`),
  ];
}

function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeHtmlText(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function safeJsonLd(obj: unknown): string {
  return JSON.stringify(obj).replace(/</g, '\\u003c');
}

function toAbsoluteUrl(pathOrUrl: string, baseUrl: string): string {
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  return `${baseUrl}${pathOrUrl.startsWith('/') ? '' : '/'}${pathOrUrl}`;
}

export function getPageMetadata(route: PageRoute) {
  const baseUrl = SITE_CONFIG.siteUrl.replace(/\/$/, '');
  const defaultOgImageUrl = toAbsoluteUrl(SITE_CONFIG.defaultOgImage, baseUrl);
  // 모든 페이지가 같은 사업체를 가리키도록 하는 고정 식별자 (상세 정보는 홈 화면에 있음)
  const organizationId = `${baseUrl}/#organization`;
  const organizationRef = {
    '@type': 'AccountingService',
    '@id': organizationId,
    name: SITE_CONFIG.siteName,
    url: `${baseUrl}/`,
  };

  if (route.type === 'home') {
    const url = `${baseUrl}/`;
    const title = SITE_CONFIG.defaultTitle;
    const description = SITE_CONFIG.defaultDescription;
    const jsonLd = [
      {
        '@context': 'https://schema.org',
        '@type': 'AccountingService',
        '@id': organizationId,
        name: SITE_CONFIG.siteName,
        url,
        logo: toAbsoluteUrl(SITE_CONFIG.business.logo, baseUrl),
        image: defaultOgImageUrl,
        description,
        telephone: SITE_CONFIG.business.phoneInternational,
        email: DEFAULT_WEBSITE_DATA.representative.email || SITE_CONFIG.email,
        address: {
          '@type': 'PostalAddress',
          streetAddress: SITE_CONFIG.business.streetAddress,
          addressLocality: SITE_CONFIG.business.addressLocality,
          addressRegion: SITE_CONFIG.business.addressRegion,
          postalCode: SITE_CONFIG.business.postalCode,
          addressCountry: 'KR',
        },
        openingHoursSpecification: [
          {
            '@type': 'OpeningHoursSpecification',
            dayOfWeek: SITE_CONFIG.business.openingDays,
            opens: SITE_CONFIG.business.opens,
            closes: SITE_CONFIG.business.closes,
          },
        ],
        sameAs: SITE_CONFIG.business.sameAs,
        founder: {
          '@type': 'Person',
          name: DEFAULT_WEBSITE_DATA.representative.name,
          jobTitle: DEFAULT_WEBSITE_DATA.representative.role,
          alumniOf: '서강대학교',
        },
        areaServed: 'KR',
        knowsAbout: [
          '부동산 상속세 신고',
          '상속재산 평가',
          '상속재산 분할 검토',
          '상속세 세무조사 대응',
          '부동산 증여세·부담부증여·가족 간 거래',
          '부동산 양도소득세',
          '재건축·재개발 조합원입주권 양도소득세',
          '상가·토지 양도',
          '부동산 임대업·매매업 세무',
          '부동산 취득·양도세 경정청구',
        ],
        makesOffer: SERVICES.map((service) => ({
          '@type': 'Offer',
          itemOffered: {
            '@type': 'Service',
            name: service.title,
            description: service.seoDescription,
            url: `${baseUrl}/services/${service.slug}/`,
          },
        })),
      },
    ];
    return {
      title,
      description,
      url,
      image: defaultOgImageUrl,
      ogType: 'website',
      robots: 'index, follow',
      jsonLd,
    };
  }

  if (route.type === 'columns') {
    const url = `${baseUrl}/columns/`;
    const title = `세무 칼럼 | ${SITE_CONFIG.siteName}`;
    const description =
      '부동산 세금, 재건축·재개발, 양도소득세, 상속·증여 등 세무회계 정아 김소정 대표 세무사가 집필한 부동산·세금 매거진 아카이브입니다.';
    const jsonLd = [
      {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: title,
        description,
        url,
        inLanguage: 'ko-KR',
        mainEntity: {
          '@type': 'ItemList',
          itemListElement: COLUMNS.map((col, idx) => ({
            '@type': 'ListItem',
            position: idx + 1,
            url: `${baseUrl}/columns/${col.slug}/`,
            name: col.title,
          })),
        },
      },
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: '홈', item: `${baseUrl}/` },
          { '@type': 'ListItem', position: 2, name: '세무 칼럼', item: url },
        ],
      },
    ];
    return {
      title,
      description,
      url,
      image: defaultOgImageUrl,
      ogType: 'website',
      robots: 'index, follow',
      jsonLd,
    };
  }

  if (route.type === 'columns-category') {
    const { category } = route;
    const url = `${baseUrl}/columns/category/${category.slug}/`;
    const title = `${category.name} | 세무 칼럼 | ${SITE_CONFIG.siteName}`;
    const description = `${category.name} 분야 칼럼 모음. ${category.description}`;
    const items = getColumnsByCategorySlug(category.slug);
    const jsonLd = [
      {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: title,
        description,
        url,
        inLanguage: 'ko-KR',
        mainEntity: {
          '@type': 'ItemList',
          itemListElement: items.map((col, idx) => ({
            '@type': 'ListItem',
            position: idx + 1,
            url: `${baseUrl}/columns/${col.slug}/`,
            name: col.title,
          })),
        },
      },
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: '홈', item: `${baseUrl}/` },
          { '@type': 'ListItem', position: 2, name: '세무 칼럼', item: `${baseUrl}/columns/` },
          { '@type': 'ListItem', position: 3, name: category.name, item: url },
        ],
      },
    ];
    return {
      title,
      description,
      url,
      image: defaultOgImageUrl,
      ogType: 'website',
      robots: 'index, follow',
      jsonLd,
    };
  }

  if (route.type === 'column-detail') {
    const { article } = route;
    const url = `${baseUrl}/columns/${article.slug}/`;
    const title = article.seoTitle || `${article.title} | ${SITE_CONFIG.siteName}`;
    const description = article.seoDescription || article.excerpt;
    const image = toAbsoluteUrl(article.coverImage || SITE_CONFIG.defaultOgImage, baseUrl);

    const jsonLd: unknown[] = [
      {
        '@context': 'https://schema.org',
        '@type': 'Article',
        headline: article.title,
        description,
        image: [image],
        datePublished: article.publishedAt,
        dateModified: article.updatedAt || article.publishedAt,
        inLanguage: 'ko-KR',
        keywords: article.tags.join(', '),
        articleSection: article.category,
        author: {
          '@type': 'Person',
          name: article.author,
          jobTitle: SITE_CONFIG.representativeRole,
          worksFor: organizationRef,
        },
        publisher: organizationRef,
        mainEntityOfPage: {
          '@type': 'WebPage',
          '@id': url,
        },
      },
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: '홈', item: `${baseUrl}/` },
          { '@type': 'ListItem', position: 2, name: '세무 칼럼', item: `${baseUrl}/columns/` },
          {
            '@type': 'ListItem',
            position: 3,
            name: article.category,
            item: `${baseUrl}/columns/category/${article.categorySlug}/`,
          },
          { '@type': 'ListItem', position: 4, name: article.title, item: url },
        ],
      },
    ];

    if (article.faqs.length > 0) {
      jsonLd.push({
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: article.faqs.map((faq) => ({
          '@type': 'Question',
          name: faq.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: faq.answer,
          },
        })),
      });
    }

    return {
      title,
      description,
      url,
      image,
      ogType: 'article',
      publishedAt: article.publishedAt,
      updatedAt: article.updatedAt,
      robots: 'index, follow',
      jsonLd,
    };
  }

  if (route.type === 'service-detail') {
    const { service } = route;
    const url = `${baseUrl}/services/${service.slug}/`;
    const jsonLd = [
      {
        '@context': 'https://schema.org',
        '@type': 'Service',
        name: service.title,
        serviceType: service.title,
        description: service.seoDescription,
        url,
        inLanguage: 'ko-KR',
        provider: organizationRef,
        areaServed: DEFAULT_WEBSITE_DATA.regionsCovered.map((region) => ({ '@type': 'Place', name: region })),
        audience: { '@type': 'Audience', audienceType: service.audience.join(' / ') },
      },
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: '홈', item: `${baseUrl}/` },
          { '@type': 'ListItem', position: 2, name: service.title, item: url },
        ],
      },
      {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: service.faq.map((item) => ({
          '@type': 'Question',
          name: item.question,
          acceptedAnswer: { '@type': 'Answer', text: item.answer },
        })),
      },
    ];
    return {
      title: service.seoTitle,
      description: service.seoDescription,
      url,
      image: defaultOgImageUrl,
      ogType: 'website',
      updatedAt: service.updatedAt,
      robots: 'index, follow',
      jsonLd,
    };
  }

  if (route.type === 'calculators') {
    const url = `${baseUrl}/calculators/`;
    const title = `세금 계산기 | ${SITE_CONFIG.siteName}`;
    const description =
      '세무회계 정아 김소정 대표 세무사가 직접 설계한 부동산 세금 계산기 모음입니다. 재건축·재개발 양도소득세를 단계별 계산 과정과 함께 확인할 수 있습니다.';
    const jsonLd = [
      {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: title,
        description,
        url,
        inLanguage: 'ko-KR',
        mainEntity: {
          '@type': 'ItemList',
          itemListElement: CALCULATORS.map((calc, idx) => ({
            '@type': 'ListItem',
            position: idx + 1,
            url: `${baseUrl}/calculators/${calc.slug}/`,
            name: calc.title,
          })),
        },
      },
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: '홈', item: `${baseUrl}/` },
          { '@type': 'ListItem', position: 2, name: '세금 계산기', item: url },
        ],
      },
    ];
    return {
      title,
      description,
      url,
      image: defaultOgImageUrl,
      ogType: 'website',
      robots: 'index, follow',
      jsonLd,
    };
  }

  if (route.type === 'calculator-detail') {
    const { calculator } = route;
    const url = `${baseUrl}/calculators/${calculator.slug}/`;
    const title = calculator.seoTitle || `${calculator.title} | ${SITE_CONFIG.siteName}`;
    const description = calculator.seoDescription || `${calculator.description} (${calculator.basis})`;
    const jsonLd = [
      {
        '@context': 'https://schema.org',
        '@type': 'WebApplication',
        name: calculator.title,
        description,
        url,
        inLanguage: 'ko-KR',
        applicationCategory: 'FinanceApplication',
        operatingSystem: 'All',
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'KRW' },
        dateModified: calculator.updatedAt,
        author: {
          '@type': 'Person',
          name: SITE_CONFIG.representativeName,
          jobTitle: SITE_CONFIG.representativeRole,
          worksFor: organizationRef,
        },
        publisher: organizationRef,
      },
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: '홈', item: `${baseUrl}/` },
          { '@type': 'ListItem', position: 2, name: '세금 계산기', item: `${baseUrl}/calculators/` },
          { '@type': 'ListItem', position: 3, name: calculator.title, item: url },
        ],
      },
      ...(calculator.slug === 'reconstruction-capital-gains-tax'
        ? [
            {
              '@context': 'https://schema.org',
              '@type': 'FAQPage',
              mainEntity: RECONSTRUCTION_CGT_FAQ.map((item) => ({
                '@type': 'Question',
                name: item.question,
                acceptedAnswer: { '@type': 'Answer', text: item.answer.join(' ') },
              })),
            },
          ]
        : []),
    ];
    return {
      title,
      description,
      url,
      image: defaultOgImageUrl,
      ogType: 'website',
      updatedAt: calculator.updatedAt,
      robots: 'index, follow',
      jsonLd,
    };
  }

  return {
    title: `페이지를 찾을 수 없습니다 | ${SITE_CONFIG.siteName}`,
    description: SITE_CONFIG.defaultDescription,
    url: `${baseUrl}${route.pathname}`,
    image: defaultOgImageUrl,
    ogType: 'website',
    robots: 'noindex, follow',
    jsonLd: [],
  };
}

export function buildHeadTags(route: PageRoute): string {
  const meta = getPageMetadata(route);
  const baseUrl = SITE_CONFIG.siteUrl.replace(/\/$/, '');

  const tags: string[] = [
    `<title>${escapeHtmlText(meta.title)}</title>`,
    `<meta name="description" content="${escapeHtmlAttr(meta.description)}" />`,
    `<meta name="robots" content="${escapeHtmlAttr(meta.robots)}" />`,
    `<link rel="canonical" href="${escapeHtmlAttr(meta.url)}" />`,
    `<link rel="alternate" type="application/rss+xml" title="${escapeHtmlAttr(SITE_CONFIG.siteName)} RSS" href="${escapeHtmlAttr(`${baseUrl}/rss.xml`)}" />`,
    `<meta property="og:type" content="${escapeHtmlAttr(meta.ogType)}" />`,
    `<meta property="og:site_name" content="${escapeHtmlAttr(SITE_CONFIG.siteName)}" />`,
    `<meta property="og:locale" content="ko_KR" />`,
    `<meta property="og:title" content="${escapeHtmlAttr(meta.title)}" />`,
    `<meta property="og:description" content="${escapeHtmlAttr(meta.description)}" />`,
    `<meta property="og:url" content="${escapeHtmlAttr(meta.url)}" />`,
    `<meta property="og:image" content="${escapeHtmlAttr(meta.image)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${escapeHtmlAttr(meta.title)}" />`,
    `<meta name="twitter:description" content="${escapeHtmlAttr(meta.description)}" />`,
    `<meta name="twitter:image" content="${escapeHtmlAttr(meta.image)}" />`,
  ];

  if ('publishedAt' in meta && meta.publishedAt) {
    tags.push(`<meta property="article:published_time" content="${escapeHtmlAttr(meta.publishedAt)}" />`);
  }
  if ('updatedAt' in meta && meta.updatedAt) {
    tags.push(`<meta property="article:modified_time" content="${escapeHtmlAttr(meta.updatedAt)}" />`);
  }

  for (const schema of meta.jsonLd) {
    tags.push(`<script type="application/ld+json">${safeJsonLd(schema)}</script>`);
  }

  return tags.join('\n    ');
}
