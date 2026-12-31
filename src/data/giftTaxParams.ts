/**
 * 상속세·증여세·취득세 계산기 기준값
 *
 * 세법이 바뀌면 이 파일의 숫자만 고치면 세 계산기에 함께 반영됩니다.
 * (원본: 엑셀 「상속세 계산기」 계산 시트 F. 기준값, 「증여세·취득세 계산기」 계산 시트 H. 기준값)
 * 양도소득세 세율과 장기보유특별공제는 capitalGainsTaxParams.ts 를 씁니다.
 *
 * 수정 후에는 `npm run test:calc` 로 엑셀 결과와 일치하는지 확인하세요.
 */
export const GIFT_TAX_PARAMS = {
  /** 화면에 표시하는 적용 기준 */
  basisLabel: '2027년 1월 1일 시행 세법 기준',

  /** 상속세·증여세 세율 (과세표준 초과 기준, 세율) */
  brackets: [
    { over: 0, rate: 0.1 },
    { over: 100_000_000, rate: 0.2 },
    { over: 500_000_000, rate: 0.3 },
    { over: 1_000_000_000, rate: 0.4 },
    { over: 3_000_000_000, rate: 0.5 },
  ],
  /** 신고세액공제율 */
  filingCreditRate: 0.03,
  /** 세대생략 할증률 (미성년자가 20억 원 초과로 받으면 minorLarge) */
  generationSkip: { rate: 0.3, minorLargeRate: 0.4, minorLargeOver: 2_000_000_000 },

  /** 사전증여 유형별 기준 */
  priorGift: {
    /** 금전 무상대출 적정 이자율 */
    loanRate: 0.046,
    /** 금전 무상대출 과세 기준 (연 이익) */
    loanThreshold: 10_000_000,
    /** 부동산 무상 사용 이익률 (연) */
    freeUseRate: 0.02,
    /** 부동산 무상 사용 5년 현재가치 계수 */
    freeUseFactor: 3.79079,
    /** 부동산 무상 사용 과세 기준 (5년 이익) */
    freeUseThreshold: 100_000_000,
    /** 특정법인 증여의제 과세 기준 (주주별 연 이익) */
    corporationThreshold: 100_000_000,
    /** 저가 양수 기준: 시가의 30% 와 3억 원 중 작은 금액 */
    lowPriceRatio: 0.3,
    lowPriceAmount: 300_000_000,
    /** 동일인 합산 최소 금액 (증여세) */
    aggregationMinimum: 10_000_000,
  },

  /** 증여재산공제 (10년간 공제 구분별 한도) */
  giftDeduction: {
    spouse: 600_000_000,
    ascendant: 50_000_000,
    ascendantToMinor: 20_000_000,
    descendant: 50_000_000,
    otherRelative: 10_000_000,
    /** 혼인·출산 증여재산공제 한도 */
    marriageBirth: 100_000_000,
  },

  /** 가족 간 저가 매매 */
  familySale: {
    /** 양도세를 시가로 계산하는 기준: 시가의 5% 또는 3억 원 */
    unfairRatio: 0.05,
    unfairAmount: 300_000_000,
  },

  /** 취득세 */
  acquisition: {
    /** 주택 매매 1% 상한 가액, 3% 하한 가액 */
    houseLowCap: 600_000_000,
    houseHighFloor: 900_000_000,
    /** 증여 취득세율 */
    giftRate: 0.035,
    /** 중과세율 (조정대상지역 2주택·그 외 3주택) */
    heavyRate8: 0.08,
    /** 중과세율 (조정대상지역 3주택·그 외 4주택 이상, 증여 중과) */
    heavyRate12: 0.12,
    /** 주택 외 부동산 매매, 농지 매매 */
    otherRealEstateRate: 0.04,
    farmlandRate: 0.03,
    /** 증여 중과 시가표준액 기준 */
    giftHeavyStandardPrice: 300_000_000,
    /** 상속: 농지 외, 무주택 가구 1주택, 농지 합계세율, 지방교육세율 */
    inheritRate: 0.028,
    inheritOneHouseRate: 0.008,
    inheritFarmlandTotalRate: 0.0256,
    inheritEducationRate: 0.0016,
    inheritRuralRate: 0.002,
  },

  /** 취득세 감면 */
  relief: {
    /** 생애최초·출산양육 가액 한도 */
    priceCap: 1_200_000_000,
    firstHomeCap: 2_000_000,
    firstHomeSmallCap: 3_000_000,
    firstHomeUntil: '2028-12-31',
    birthCap: 5_000_000,
    birthUntil: '2028-12-31',
    depopulationRate: 0.25,
    depopulationCap: 750_000,
    depopulationCapWithOrdinance: 1_500_000,
    depopulationPriceCap: 300_000_000,
    depopulationPriceCapOutsideCapital: 1_200_000_000,
    depopulationUntil: '2028-12-31',
  },

  /** 상속세 공제와 기준 */
  inheritance: {
    basicDeduction: 200_000_000,
    lumpSumDeduction: 500_000_000,
    childDeduction: 50_000_000,
    minorDeductionPerYear: 10_000_000,
    elderlyDeduction: 50_000_000,
    spouseMinimum: 500_000_000,
    spouseMaximum: 3_000_000_000,
    financialSmall: 20_000_000,
    financialRate: 0.2,
    financialCap: 200_000_000,
    cohabitHouseCap: 600_000_000,
    funeralMinimum: 5_000_000,
    funeralCap: 10_000_000,
    columbariumCap: 5_000_000,
    /** 추정상속재산: 1년 내 2억 원, 2년 내 5억 원, 차감 MIN(20%, 2억 원) */
    presumedOneYear: 200_000_000,
    presumedTwoYears: 500_000_000,
    presumedRatio: 0.2,
    presumedCap: 200_000_000,
    /** 사전증여 차감·증여세액공제를 적용하는 과세가액 기준 */
    priorGiftLimitOver: 500_000_000,
  },
};

export type GiftTaxParams = typeof GIFT_TAX_PARAMS;
