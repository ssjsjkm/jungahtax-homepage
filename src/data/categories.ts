import { CategoryMeta } from '../types';

export const COLUMN_CATEGORIES: CategoryMeta[] = [
  {
    slug: 'real-estate-tax',
    name: '부동산 세금',
    description: '취득·보유·처분 전 과정에서 부동산 소유자가 점검해야 할 핵심 세목과 판단 기준을 다룹니다.',
  },
  {
    slug: 'reconstruction',
    name: '재건축·재개발',
    description: '조합원입주권, 관리처분·청산금, 준공 전후 매도와 1+1 분양 등 정비사업 세무 쟁점을 정리합니다.',
  },
  {
    slug: 'capital-gains-tax',
    name: '양도소득세',
    description: '1세대 1주택 비과세, 장기보유특별공제, 다주택자 매도 순서 및 가족 간 양도 쟁점을 설명합니다.',
  },
  {
    slug: 'inheritance-gift',
    name: '상속·증여',
    description: '부동산 및 특수자산의 평가, 사전 증여와 상속 전략, 세무조사 대비 실무를 다룹니다.',
  },
  {
    slug: 'real-estate-insight',
    name: '부동산 인사이트',
    description: '정비사업 및 부동산 시장 변화 속에서 세법 관점으로 읽어야 할 주요 흐름과 체크포인트를 전합니다.',
  },
  {
    slug: 'tax-column',
    name: '세무 칼럼',
    description: '법인세·종합소득세·부가가치세 등 사업자와 개인 자산가가 의사결정 전에 확인해야 할 실무 칼럼입니다.',
  },
];

export function getCategoryBySlug(slug: string): CategoryMeta | undefined {
  return COLUMN_CATEGORIES.find((cat) => cat.slug === slug);
}

export function getCategoryByName(name: string): CategoryMeta | undefined {
  return COLUMN_CATEGORIES.find((cat) => cat.name === name);
}
