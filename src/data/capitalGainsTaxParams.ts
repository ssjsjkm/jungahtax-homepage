/**
 * 양도소득세 세율표·파라미터
 *
 * 세법이 바뀌면 이 파일의 숫자만 고치면 계산기 전체에 반영됩니다.
 * (원본: 엑셀 「재건축·재개발 양도소득세 계산 모델」의 '세율표' 시트, 현행 열)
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
  basisLabel: '2027년 12월 31일 이전 양도분 기준',

  /** 이 날짜(포함)까지의 양도분만 계산합니다. 2028년 이후는 개정 세법 적용 대상입니다. */
  lastSupportedTransferDate: '2027-12-31',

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

  /** 표1 — 일반 장기보유특별공제 (소득세법 §95② 표1) */
  table1: {
    ratePerYear: 0.02,
    maxRate: 0.3,
    minHoldingYears: 3,
  },

  /** 표2 — 1세대1주택 장기보유특별공제 (소득세법 §95② 표2, 시행령 §159의4) */
  table2: {
    holdingRatePerYear: 0.04,
    holdingMaxRate: 0.4,
    residenceRatePerYear: 0.04,
    residenceMaxRate: 0.4,
    totalMaxRate: 0.8,
    minHoldingYears: 3,
    minResidenceYears: 2,
    /** 거주 2년 이상 3년 미만 특례 공제율 (보유 3년 이상) */
    shortResidenceRate: 0.08,
  },

  /**
   * 준공 후 양도 시 청산금납부분의 거주기간
   * 'newOnly' = 신축주택 입주 후 거주만, 'combined' = 종전주택 + 신축주택 통산
   */
  liquidationResidenceMode: 'newOnly' as 'newOnly' | 'combined',
};

export type CgtParams = typeof CGT_PARAMS;
