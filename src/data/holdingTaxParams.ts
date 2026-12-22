/**
 * 보유세(재산세·종합부동산세) 세율·공제 기준
 *
 * 세법이 바뀌면 이 파일의 숫자만 고치면 보유세 계산기에 반영됩니다.
 *  - 종합부동산세: 종합부동산세법 일부개정법률안(대안, 의안번호 2223417) 기준. 2027년 1월 1일 시행
 *  - 재산세: 지방세법 제111조·제111조의2·제112조, 지방세법 시행령 제109조 (2026년 12월 현행)
 *
 * 수정 후에는 `npm run test:calc` 로 검증하세요.
 */

export interface RateBracket {
  /** 과세표준 초과 기준(원) */
  over: number;
  /** 세율 */
  rate: number;
}

export const HOLDING_TAX_PARAMS = {
  /** 화면에 표시하는 적용 기준 */
  basisLabel: '2026년 세제개편안 기준',

  /** 계산할 수 있는 과세연도 (6월 1일 기준) */
  taxYears: [2027, 2028],

  // ───────── 재산세 (주택) ─────────
  propertyTax: {
    /** 표준세율 (지방세법 §111①3호) */
    standardBrackets: [
      { over: 0, rate: 0.001 },
      { over: 60_000_000, rate: 0.0015 },
      { over: 150_000_000, rate: 0.0025 },
      { over: 300_000_000, rate: 0.004 },
    ] as RateBracket[],
    /** 1세대 1주택 특례세율 — 공시가격 9억 원 이하 (지방세법 §111의2) */
    oneHouseBrackets: [
      { over: 0, rate: 0.0005 },
      { over: 60_000_000, rate: 0.001 },
      { over: 150_000_000, rate: 0.002 },
      { over: 300_000_000, rate: 0.0035 },
    ] as RateBracket[],
    /** 특례세율을 적용하는 공시가격 상한 */
    oneHouseRateMaxPrice: 900_000_000,
    /** 공정시장가액비율 — 주택 일반 (시행령 §109①2호) */
    fairMarketRatio: 0.6,
    /**
     * 공정시장가액비율 — 1세대 1주택 특례.
     * 시행령은 2026년도 납세의무 성립분까지만 정하고 있습니다(해마다 연장되어 옴).
     * 2027년 이후에도 같은 비율이 이어진다고 가정한 값이므로, 시행령이 개정되면 고치세요.
     * 특례가 끝나면 assumeOneHouseRatioContinues 를 false 로 바꾸면 60%가 적용됩니다.
     */
    assumeOneHouseRatioContinues: true,
    oneHouseRatios: [
      { maxPrice: 300_000_000, ratio: 0.43 },
      { maxPrice: 600_000_000, ratio: 0.44 },
      { maxPrice: Infinity, ratio: 0.45 },
    ],
    /** 도시지역분 세율 (지방세법 §112①2호) */
    urbanAreaRate: 0.0014,
    /** 지방교육세율 — 재산세 본세 대비 (지방세법 §151) */
    localEducationTaxRate: 0.2,
  },

  // ───────── 종합부동산세 (주택분) ─────────
  comprehensiveTax: {
    /** 공정시장가액비율 (개정안 §8①: 70~100% 범위에서 시행령으로 정함. 하한 70% 적용) */
    fairMarketRatio: 0.7,
    /** 납세의무 기준 — 1세대 1주택자 (§7①1호) */
    oneHouseThreshold: 1_400_000_000,
    /** 납세의무 기준 — 그 외 (§7①3호) */
    otherThreshold: 900_000_000,
    /** 기본공제 — 1세대 1주택 거주 / 비거주 (§8①1호) */
    oneHouseDeductionResiding: 1_400_000_000,
    oneHouseDeductionNotResiding: 1_200_000_000,
    /** 기본공제 — 부부 공동명의 1주택 각자 거주 / 비거주 (§8①2호) */
    jointDeductionResiding: 900_000_000,
    jointDeductionNotResiding: 600_000_000,
    /** 기본공제 — 그 외: 기본 4억 + 5억 × 거주주택가액 ÷ 주택가액 합계 (§8①4호) */
    otherDeductionBase: 400_000_000,
    otherDeductionResidingExtra: 500_000_000,
    /** 세율 — 2027년 (2주택 이하, §9①1호가목) */
    brackets2027: [
      { over: 0, rate: 0.005 },
      { over: 300_000_000, rate: 0.007 },
      { over: 600_000_000, rate: 0.013 },
      { over: 1_200_000_000, rate: 0.015 },
      { over: 2_500_000_000, rate: 0.02 },
      { over: 5_000_000_000, rate: 0.027 },
      { over: 9_400_000_000, rate: 0.035 },
    ] as RateBracket[],
    /** 세율 — 2028년 이후 (§9①2호) */
    bracketsFrom2028: [
      { over: 0, rate: 0.005 },
      { over: 300_000_000, rate: 0.007 },
      { over: 600_000_000, rate: 0.013 },
      { over: 1_200_000_000, rate: 0.02 },
      { over: 2_500_000_000, rate: 0.03 },
      { over: 5_000_000_000, rate: 0.04 },
      { over: 9_400_000_000, rate: 0.05 },
    ] as RateBracket[],
    /** 연령별 세액공제 (§9⑥) */
    ageCredits: [
      { minAge: 70, rate: 0.4 },
      { minAge: 65, rate: 0.3 },
      { minAge: 60, rate: 0.2 },
    ],
    /** 거주기간별 세액공제 (§9⑧) */
    residenceCredits: [
      { minYears: 15, rate: 0.5 },
      { minYears: 10, rate: 0.4 },
      { minYears: 5, rate: 0.2 },
    ],
    /** 보유기간별 세액공제 — 2027년에만, 거주공제와 비교해 큰 쪽 (§9⑨) */
    holdingCredits2027: [
      { minYears: 15, rate: 0.25 },
      { minYears: 10, rate: 0.2 },
      { minYears: 5, rate: 0.1 },
    ],
    /** 공제율 합계 한도 (§9⑤) */
    creditRateCap: 0.8,
    /** 세액공제액 한도 — 2027년 / 2028년 이후 (§9⑤ 단서) */
    creditAmountCap2027: 8_000_000,
    creditAmountCapFrom2028: 6_000_000,
    /** 농어촌특별세율 (종합부동산세액 대비) */
    ruralSpecialTaxRate: 0.2,
    /** 재산세 중복분 차감에 쓰는 재산세 표준세율 (간이 계산) */
    propertyTaxOverlapRate: 0.004,
  },
};

export type HoldingTaxParams = typeof HOLDING_TAX_PARAMS;
