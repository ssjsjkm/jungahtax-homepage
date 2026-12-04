/**
 * 세금 계산기 목록
 * 새 계산기를 추가할 때 여기에 한 항목을 더하고, App.tsx 에 화면을 연결합니다.
 */
export interface CalculatorMeta {
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  /** 적용 기준 (목록 카드에 표시) */
  basis: string;
  /** 마지막 수정일 (사이트맵용) */
  updatedAt: string;
  /** 검색 결과에 보이는 제목·설명 (없으면 title·description 사용) */
  seoTitle?: string;
  seoDescription?: string;
}

export const CALCULATORS: CalculatorMeta[] = [
  {
    slug: 'reconstruction-capital-gains-tax',
    title: '재건축·재개발 양도소득세 계산기',
    shortTitle: '재건축·재개발 양도세',
    description:
      '원조합원의 종전주택·조합원입주권·신축주택 양도, 승계조합원의 신축주택 양도, 수령한 청산금의 양도소득세를 단계별로 계산합니다. 청산금 납부·수령과 1세대 1주택 비과세 적용 여부를 선택할 수 있습니다.',
    basis: '2027년 12월 31일 이전 양도분 기준',
    updatedAt: '2026-12-04',
    seoTitle: '재건축 양도세 계산기 · 재개발 양도세 계산기 | 세무회계 정아',
    seoDescription:
      '재건축 양도세 계산기, 재개발 양도세 계산기. 원조합원·승계조합원의 종전주택·조합원입주권·신축주택 양도소득세와 청산금 양도세를 단계별로 계산합니다. 청산금 납부·수령, 1세대 1주택 비과세, 청산금 세액감면 선택. 2027년 12월 31일 이전 양도분 기준.',
  },
];

export function getCalculatorBySlug(slug: string): CalculatorMeta | undefined {
  return CALCULATORS.find((calc) => calc.slug === slug);
}
