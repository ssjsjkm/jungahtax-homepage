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
    title: '재건축·재개발 양도세 계산기',
    shortTitle: '재건축·재개발 양도세',
    description:
      '원조합원의 종전주택·조합원입주권·신축주택 양도, 승계조합원의 신축주택 양도, 수령한 청산금의 양도소득세를 단계별로 계산합니다. 청산금 납부·수령과 1세대 1주택 비과세 적용 여부를 선택할 수 있습니다.',
    basis: '2026년 세제개편안 기준',
    updatedAt: '2026-12-22',
    seoTitle: '재건축 양도세 계산기 · 재개발 양도세 계산기 | 세무회계 정아',
    seoDescription:
      '재건축 양도세 계산기, 재개발 양도세 계산기. 원조합원·승계조합원의 종전주택·조합원입주권·신축주택 양도소득세와 청산금 양도세를 단계별로 계산합니다. 청산금 납부·수령, 1세대 1주택 비과세, 2028·2029년 이후 양도분의 장기거주 소득공제 개정안 반영.',
  },
  {
    slug: 'capital-gains-tax',
    title: '양도세 계산기 (주택)',
    shortTitle: '주택 양도세',
    description:
      '주택을 양도할 때의 양도소득세를 단계별로 계산합니다. 1세대 1주택 비과세 적용 여부, 보유·거주기간, 양도 시기(2027년까지·2028년·2029년 이후)에 따른 장기보유특별공제 변화를 반영합니다.',
    basis: '2026년 세제개편안 기준',
    updatedAt: '2026-12-22',
    seoTitle: '양도세 계산기 | 주택 양도소득세 계산 (2028·2029년 개정안 반영) | 세무회계 정아',
    seoDescription:
      '양도세 계산기. 주택 양도소득세를 1세대 1주택 비과세, 장기보유특별공제, 기본공제까지 단계별로 계산합니다. 2028년·2029년 이후 양도분의 장기거주 소득공제 개정안과 공제 한도를 반영했습니다.',
  },
  {
    slug: 'inherited-house-capital-gains-tax',
    title: '상속주택 양도세 계산기',
    shortTitle: '상속주택 양도세',
    description:
      '상속받은 주택을 양도할 때의 양도소득세를 상속인별로 계산합니다. 공동상속 지분, 동일세대 여부, 선순위 상속주택 여부에 따라 비과세와 장기보유특별공제를 판정하고, 일반주택과의 양도 순서를 비교합니다.',
    basis: '2026년 12월 개정 세법 기준',
    updatedAt: '2026-12-30',
    seoTitle: '상속주택 양도세 계산기 | 공동상속주택·일반주택 양도 순서 비교 | 세무회계 정아',
    seoDescription:
      '상속주택 양도세 계산기. 상속받은 주택의 양도소득세를 상속인별 지분으로 계산합니다. 공동상속주택 소수지분, 동일세대 상속, 선순위 상속주택, 1세대 1주택 비과세와 2028·2029년 이후 공제율을 반영하고, 일반주택과 상속주택 중 어느 쪽을 먼저 양도하는 것이 유리한지 비교합니다.',
  },
  {
    slug: 'holding-tax',
    title: '보유세 계산기 (재산세·종합부동산세)',
    shortTitle: '보유세',
    description:
      '주택 1채의 재산세와 종합부동산세를 계산합니다. 1세대 1주택 여부와 거주 여부, 부부 공동명의의 1주택 특례와 각자 과세 비교를 반영합니다.',
    basis: '2026년 세제개편안 기준 · 2027년, 2028년 이후 과세분',
    updatedAt: '2026-12-22',
    seoTitle: '보유세 계산기 | 재산세·종합부동산세 계산 (2027년 개정안 반영) | 세무회계 정아',
    seoDescription:
      '보유세 계산기. 주택 재산세와 종합부동산세를 공시가격으로 계산합니다. 2027년부터 바뀌는 종합부동산세 기본공제(거주 14억 원), 세율, 거주기간 세액공제와 부부 공동명의 비교를 반영했습니다.',
  },
];

export function getCalculatorBySlug(slug: string): CalculatorMeta | undefined {
  return CALCULATORS.find((calc) => calc.slug === slug);
}
