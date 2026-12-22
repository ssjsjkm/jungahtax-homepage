/**
 * 양도소득세 세율표·파라미터
 *
 * 세법이 바뀌면 이 파일의 숫자만 고치면 계산기 전체에 반영됩니다.
 * (원본: 엑셀 「재건축·재개발 양도소득세 계산 모델」의 '세율표' 시트, 현행 열과 ④ 추가 파라미터)
 *
 * 수정 후에는 `npm run test:calc` 로 엑셀 결과와 일치하는지 확인하세요.
 */

export interface TaxBracket {
  /** 과세표준 초과 기준(원) */
  over: number;
  /** 세율 */
  rate: number;
  /** 누진공제(원) */
  deduction: number;
}

export const CGT_PARAMS = {
  /** 화면에 표시하는 적용 기준 */
  basisLabel: '2026년 세제개편안 기준',

  /** ① 양도소득세 기본세율 (소득세법 §55①) */
  brackets: [
    { over: 0, rate: 0.06, deduction: 0 },
    { over: 14_000_000, rate: 0.15, deduction: 1_260_000 },
    { over: 50_000_000, rate: 0.24, deduction: 5_760_000 },
    { over: 88_000_000, rate: 0.35, deduction: 15_440_000 },
    { over: 150_000_000, rate: 0.38, deduction: 19_940_000 },
    { over: 300_000_000, rate: 0.4, deduction: 25_940_000 },
    { over: 500_000_000, rate: 0.42, deduction: 35_940_000 },
    { over: 1_000_000_000, rate: 0.45, deduction: 65_940_000 },
  ] as TaxBracket[],

  /** 고가주택·고가입주권 기준 (소득세법 §89①3호·4호) */
  highPriceThreshold: 1_200_000_000,

  /** 기본공제 (소득세법 §103) */
  basicDeduction: 2_500_000,

  /**
   * 확대 기본공제 (2026 세제개편안)
   * 10년 이상 거주 + 양도가액 30억 이하 1세대1주택, 2027.1.1 이후 양도분.
   * 법안이 확정되지 않았거나 내용이 바뀌면 enabled 를 false 로 바꾸거나 숫자를 고치세요.
   */
  expandedBasicDeduction: {
    enabled: true,
    amount: 25_000_000,
    effectiveFrom: '2027-01-01',
    minResidenceYears: 10,
    maxTransferPrice: 3_000_000_000,
  },

  /** 지방소득세율 (산출세액 대비, 지방세법 §103의3) */
  localIncomeTaxRate: 0.1,

  /**
   * 장기보유특별공제(2028년~ 장기거주 소득공제) 양도 연도별 공제율
   * 양도일의 연도가 fromYear 이상인 행 중 가장 늦은 행을 적용합니다.
   *
   *  - table2: 1세대 1주택 + 보유 3년 이상 + 거주 2년 이상. 보유 공제율 + 거주 공제율 (합계 최대 80%)
   *  - table1: 그 외(보유 3년 이상). 보유 공제율과 거주 공제율(거주 2년 이상) 중 높은 것
   *  - cap: 주택별 공제 한도(원). 공동소유는 지분율로 안분. null 이면 한도 없음
   *
   * 2028년 이후 행은 소득세법 일부개정법률안(대안, 의안번호 2223414) 제95조 기준입니다.
   * 법이 공포되거나 시행령이 나오면 이 표와 basisLabel 만 고치면 됩니다.
   */
  longTermDeductionByYear: [
    {
      fromYear: 0,
      label: '2027년 12월 31일까지 양도분',
      table2: { holdingRatePerYear: 0.04, holdingMaxRate: 0.4, residenceRatePerYear: 0.04, residenceMaxRate: 0.4 },
      table1: { holdingRatePerYear: 0.02, holdingMaxRate: 0.3, residenceRatePerYear: 0, residenceMaxRate: 0 },
      cap: null as number | null,
    },
    {
      fromYear: 2028,
      label: '2028년 양도분',
      table2: { holdingRatePerYear: 0.02, holdingMaxRate: 0.2, residenceRatePerYear: 0.06, residenceMaxRate: 0.6 },
      table1: { holdingRatePerYear: 0.01, holdingMaxRate: 0.15, residenceRatePerYear: 0.02, residenceMaxRate: 0.3 },
      cap: 2_000_000_000 as number | null,
    },
    {
      fromYear: 2029,
      label: '2029년 1월 1일 이후 양도분',
      table2: { holdingRatePerYear: 0, holdingMaxRate: 0, residenceRatePerYear: 0.08, residenceMaxRate: 0.8 },
      table1: { holdingRatePerYear: 0, holdingMaxRate: 0, residenceRatePerYear: 0.02, residenceMaxRate: 0.3 },
      cap: 1_000_000_000 as number | null,
    },
  ],

  /** 공제 적용 요건 (연도 공통) */
  longTermDeductionRequirements: {
    /** 최소 보유기간(년) */
    minHoldingYears: 3,
    /** 거주 공제를 받기 위한 최소 거주기간(년) */
    minResidenceYears: 2,
    /** 표2 보유 + 거주 합계 최대 공제율 */
    totalMaxRate: 0.8,
  },

  /**
   * 주택·입주권 단기 보유 세율 (소득세법 §104①2호·3호)
   * 입주권 양도, 승계조합원 신축주택, 청산금, 청산금 수령 후 신축주택 계산에 적용
   */
  shortTermRates: {
    /** 보유 1년 미만 */
    underOneYear: 0.7,
    /** 보유 1년 이상 2년 미만 */
    underTwoYears: 0.6,
  },

  /**
   * 승계조합원이 청산금을 받은 경우 취득가액 조정 방식
   * 'ratio' = (매수가액+취득경비) × 수령액/권리가액 을 차감, 'full' = 수령액 전액 차감
   */
  successorReceivedCostMode: 'ratio' as 'ratio' | 'full',

  /**
   * 수령한 청산금 양도세의 세액감면 (방문자가 적용 여부와 감면율을 직접 선택)
   * rates 를 고치면 화면의 감면율 선택지가 바뀝니다.
   */
  settlementReduction: {
    /** 선택할 수 있는 감면율 */
    rates: [0.1, 0.15, 0.3, 0.4],
    /** 감면 한도 (원) */
    cap: 200_000_000,
    /** 농어촌특별세율 (감면세액 대비) */
    ruralSpecialTaxRate: 0.2,
  },

  /**
   * 준공 후 양도 시 청산금납부분의 거주기간
   * 'newOnly' = 신축주택 입주 후 거주만, 'combined' = 종전주택 + 신축주택 통산
   */
  liquidationResidenceMode: 'newOnly' as 'newOnly' | 'combined',
};

export type CgtParams = typeof CGT_PARAMS;
