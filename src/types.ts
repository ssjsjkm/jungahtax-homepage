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

export interface WebsiteData {
  homePrinciples: Principle[];
  representative: Representative;
  services: ServiceItem[];
  heroTitle?: string;
  heroDescription?: string;
  expertise?: ExpertiseItem[];
  processes?: ServiceProcessItem[];
  theme?: {
    fontFamily?: 'sans' | 'serif' | 'mono';
    fontSize?: 'sm' | 'base' | 'lg';
    textColor?: string;
  };
}
