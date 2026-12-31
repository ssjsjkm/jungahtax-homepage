export interface Principle {
  title: string;
  description: string;
}

export interface Representative {
  name: string;
  role: string;
  philosophy: string;
  career: string[];
  imageUrl?: string;
  quote?: string;
  phone?: string;
  email?: string;
  address?: string;
}

export interface ServiceStep {
  title: string;
  stepLabel: string;
  description: string;
}

export interface ServiceItem {
  id: string;
  title: string;
  category: string;
  description: string;
  process?: string[];
  steps?: ServiceStep[];
}

export interface ExpertiseItem {
  id: string;
  title: string;
  description: string;
}

export interface ServiceProcessItem {
  id: string;
  categoryNumber: string;
  title: string;
  bullets?: string[];
  description?: string;
}

export interface WorkQuestion {
  number: string;
  question: string;
  detail: string;
}

export interface SituationItem {
  number?: string;
  title: string;
  description: string;
}

export interface PracticeCard {
  number: string;
  title: string;
  fee?: string;
  description: string;
  /** 다루는 주제 (한 줄씩) */
  tags?: string[];
  /** 독립 페이지가 있으면 그 주소 */
  href?: string;
  /** 핵심 서비스 표시 */
  core?: boolean;
}

export interface OtherServiceItem {
  title: string;
  description: string;
}

export interface WebsiteData {
  homePrinciples: Principle[];
  representative: Representative;
  services: ServiceItem[];
  heroTitle?: string;
  heroDescription?: string;
  expertise?: ExpertiseItem[];
  processes?: ServiceProcessItem[];
  workHeading?: string;
  workIntro?: string[];
  workQuestions: WorkQuestion[];
  workClosing: string;
  situations: SituationItem[];
  practiceCards: PracticeCard[];
  regionsCovered: string[];
  regionsNote: string;
  propertyTypes: { title: string; description: string }[];
  propertySummary?: string[];
  otherServices: OtherServiceItem[];
  theme?: {
    fontFamily?: 'sans' | 'serif' | 'mono';
    fontSize?: 'sm' | 'base' | 'lg';
    textColor?: string;
  };
}

import type { CalculatorMeta } from './data/calculators';
import type { ServicePage } from './data/services';

export interface CategoryMeta {
  slug: string;
  name: string;
  description: string;
}

export interface FaqItem {
  question: string;
  answer: string;
}

export interface ColumnArticle {
  slug: string;
  title: string;
  category: string;
  categorySlug: string;
  excerpt: string;
  coverImage: string;
  author: string;
  publishedAt: string;
  updatedAt: string;
  status: 'draft' | 'published';
  tags: string[];
  seoTitle: string;
  seoDescription: string;
  featured: boolean;
  readingTime: string;
  htmlContent: string;
  faqs: FaqItem[];
  keyTakeaways: string[];
  relatedSlugs?: string[];
}

export type PageRoute =
  | { type: 'home'; pathname: '/' }
  | { type: 'columns'; pathname: '/columns/' }
  | { type: 'columns-category'; pathname: string; category: CategoryMeta }
  | { type: 'column-detail'; pathname: string; article: ColumnArticle }
  | { type: 'calculators'; pathname: '/calculators/' }
  | { type: 'calculator-detail'; pathname: string; calculator: CalculatorMeta }
  | { type: 'service-detail'; pathname: string; service: ServicePage }
  | { type: 'not-found'; pathname: string };
