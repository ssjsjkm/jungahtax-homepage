/**
 * 보유세(재산세·종합부동산세) 계산 로직 — 주택 1채 기준
 *
 * 화면과 분리된 순수 계산 함수입니다. 세율·공제 기준은 src/data/holdingTaxParams.ts 에 있습니다.
 * 종합부동산세 산식은 상담자료 엑셀의 '보유세' 시트와 같고, scripts/test-calculator.ts 가 대조합니다.
 */
import { HOLDING_TAX_PARAMS, HoldingTaxParams, RateBracket } from '../data/holdingTaxParams';

export interface HoldingTaxInput {
  /** 과세연도 (6월 1일 기준) */
  taxYear: number;
  /** 공시가격 (주택 전체) */
  publicPrice: number;
  /** 1세대 1주택 여부 (사용자가 직접 선택) */
  oneHouse: boolean;
  /** 과세기준일 현재 해당 주택 거주 여부 */
  residing: boolean;
  /** 거주기간 (년) — 세액공제용 */
  residenceYears: number;
  /** 취득일 (보유기간 기산일, YYYY-MM-DD) */
  acquisitionDate: string;
  /** 단독명의 / 부부 공동명의 */
  ownership: 'single' | 'joint';
  /** 소유자 A 생년월일 (단독명의면 본인) */
  birthDateA: string;
  /** 소유자 A 지분 (0~1). 공동명의에서만 사용 */
  shareA?: number;
  /** 소유자 B(배우자) 생년월일. 공동명의에서만 사용 */
  birthDateB?: string;
}

export interface PropertyTaxResult {
  fairMarketRatio: number;
  /** 1세대 1주택 특례세율 적용 여부 */
  oneHouseRateApplied: boolean;
  taxBase: number;
  /** 재산세 본세 */
  mainTax: number;
  /** 도시지역분 */
  urbanAreaTax: number;
  /** 지방교육세 */
  localEducationTax: number;
  total: number;
}

/** 한 사람을 납세의무자로 하여 계산한 종합부동산세 */
export interface ComprehensiveTaxResult {
  /** 납세의무자가 되는 공시가격 (지분 반영) */
  price: number;
  /** 납세의무 기준금액 */
  threshold: number;
  /** 기본공제 */
  deduction: number;
  taxBase: number;
  rate: number;
  /** 산출세액 */
  grossTax: number;
  /** 재산세 중복분 차감 */
  propertyTaxOverlap: number;
  /** 차감 후 세액 */
  taxAfterOverlap: number;
  age: number | null;
  ageCreditRate: number;
  holdingYears: number;
  holdingCreditRate: number;
  residenceCreditRate: number;
  /** 연령 + 장기(거주·보유 중 큰 쪽) 공제율, 80% 한도 */
  creditRate: number;
  /** 세액공제액 (금액 한도 적용 후) */
  credit: number;
  /** 금액 한도에 걸렸는지 */
  creditCapped: boolean;
  /** 종합부동산세 */
  tax: number;
  /** 농어촌특별세 */
  ruralSpecialTax: number;
  total: number;
}

export interface HoldingTaxResult {
  propertyTax: PropertyTaxResult;
  /** (가) 1인을 납세의무자로 계산: 단독명의, 또는 공동명의 1주택 특례 */
  single: ComprehensiveTaxResult | null;
  /** (나) 부부 각자 과세: 공동명의에서만 */
  jointA: ComprehensiveTaxResult | null;
  jointB: ComprehensiveTaxResult | null;
  /** (나) 합계 (종합부동산세 + 농어촌특별세) */
  jointTotal: number | null;
  /** 적용한 방식 */
  appliedMethod: 'single' | 'special' | 'separate';
  /** 적용한 종합부동산세 + 농어촌특별세 */
  comprehensiveTotal: number;
  /** 보유세 합계 = 재산세 + 종합부동산세 + 농어촌특별세 */
  total: number;
}

function parseDate(value: string): { y: number; m: number; d: number } | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value || '');
  if (!match) return null;
  return { y: Number(match[1]), m: Number(match[2]), d: Number(match[3]) };
}

/** 과세기준일(6월 1일) 현재 만 연수 */
function fullYearsUntilJune1(start: string, taxYear: number): number {
  const s = parseDate(start);
  if (!s) return 0;
  let years = taxYear - s.y;
  if (6 < s.m || (6 === s.m && 1 < s.d)) years -= 1;
  return Math.max(years, 0);
}

/** 누진세율 세액 (구간별 합산) */
function progressiveTax(base: number, brackets: RateBracket[]): number {
  let tax = 0;
  for (let i = 0; i < brackets.length; i += 1) {
    const lower = brackets[i].over;
    const upper = i + 1 < brackets.length ? brackets[i + 1].over : Infinity;
    if (base > lower) tax += (Math.min(base, upper) - lower) * brackets[i].rate;
  }
  return tax;
}

function marginalRate(base: number, brackets: RateBracket[]): number {
  let rate = brackets[0].rate;
  for (const bracket of brackets) {
    if (base > bracket.over) rate = bracket.rate;
  }
  return rate;
}

function tierRate<T extends { rate: number }>(
  tiers: T[],
  matches: (tier: T) => boolean,
): number {
  for (const tier of tiers) {
    if (matches(tier)) return tier.rate;
  }
  return 0;
}

export function propertyTaxRatio(
  publicPrice: number,
  oneHouse: boolean,
  params: HoldingTaxParams = HOLDING_TAX_PARAMS,
): number {
  const p = params.propertyTax;
  if (!oneHouse || !p.assumeOneHouseRatioContinues) return p.fairMarketRatio;
  for (const tier of p.oneHouseRatios) {
    if (publicPrice <= tier.maxPrice) return tier.ratio;
  }
  return p.fairMarketRatio;
}

function calculatePropertyTax(input: HoldingTaxInput, params: HoldingTaxParams): PropertyTaxResult {
  const p = params.propertyTax;
  const fairMarketRatio = propertyTaxRatio(input.publicPrice, input.oneHouse, params);
  const oneHouseRateApplied = input.oneHouse && input.publicPrice <= p.oneHouseRateMaxPrice;
  const taxBase = input.publicPrice * fairMarketRatio;
  const mainTax = progressiveTax(
    taxBase,
    oneHouseRateApplied ? p.oneHouseBrackets : p.standardBrackets,
  );
  const urbanAreaTax = taxBase * p.urbanAreaRate;
  const localEducationTax = mainTax * p.localEducationTaxRate;
  return {
    fairMarketRatio,
    oneHouseRateApplied,
    taxBase,
    mainTax,
    urbanAreaTax,
    localEducationTax,
    total: mainTax + urbanAreaTax + localEducationTax,
  };
}

interface PayerOptions {
  /** 납세의무자의 공시가격 (지분 반영) */
  price: number;
  threshold: number;
  deduction: number;
  /** 1세대 1주택자 세액공제를 적용할지 */
  withCredits: boolean;
  birthDate: string;
  propertyTaxRatio: number;
}

function calculateForPayer(
  input: HoldingTaxInput,
  options: PayerOptions,
  params: HoldingTaxParams,
): ComprehensiveTaxResult {
  const c = params.comprehensiveTax;
  const { price, threshold, deduction } = options;
  const is2027 = input.taxYear < 2028;
  const brackets = is2027 ? c.brackets2027 : c.bracketsFrom2028;

  const taxBase = price <= threshold ? 0 : Math.max(price - deduction, 0) * c.fairMarketRatio;
  const grossTax = progressiveTax(taxBase, brackets);
  // 재산세 중복분 (간이): 종부세 과세표준 × 재산세 공정시장가액비율 × 재산세 표준세율
  const propertyTaxOverlap = Math.min(
    grossTax,
    taxBase * options.propertyTaxRatio * c.propertyTaxOverlapRate,
  );
  const taxAfterOverlap = grossTax - propertyTaxOverlap;

  const age = parseDate(options.birthDate)
    ? fullYearsUntilJune1(options.birthDate, input.taxYear)
    : null;
  const holdingYears = fullYearsUntilJune1(input.acquisitionDate, input.taxYear);

  let ageCreditRate = 0;
  let holdingCreditRate = 0;
  let residenceCreditRate = 0;
  if (options.withCredits) {
    ageCreditRate = age === null ? 0 : tierRate(c.ageCredits, (tier) => age >= tier.minAge);
    holdingCreditRate = is2027
      ? tierRate(c.holdingCredits2027, (tier) => holdingYears >= tier.minYears)
      : 0;
    residenceCreditRate = tierRate(
      c.residenceCredits,
      (tier) => input.residenceYears >= tier.minYears,
    );
  }
  const creditRate = Math.min(
    c.creditRateCap,
    ageCreditRate + Math.max(holdingCreditRate, residenceCreditRate),
  );
  const creditBeforeCap = taxAfterOverlap * creditRate;
  const creditCap = is2027 ? c.creditAmountCap2027 : c.creditAmountCapFrom2028;
  const credit = Math.min(creditBeforeCap, creditCap);
  const tax = taxAfterOverlap - credit;
  const ruralSpecialTax = tax * c.ruralSpecialTaxRate;

  return {
    price,
    threshold,
    deduction,
    taxBase,
    rate: marginalRate(taxBase, brackets),
    grossTax,
    propertyTaxOverlap,
    taxAfterOverlap,
    age,
    ageCreditRate,
    holdingYears,
    holdingCreditRate,
    residenceCreditRate,
    creditRate,
    credit,
    creditCapped: creditBeforeCap > creditCap,
    tax,
    ruralSpecialTax,
    total: tax + ruralSpecialTax,
  };
}

export function calculateHoldingTax(
  input: HoldingTaxInput,
  params: HoldingTaxParams = HOLDING_TAX_PARAMS,
): HoldingTaxResult {
  const c = params.comprehensiveTax;
  const propertyTax = calculatePropertyTax(input, params);
  const ratio = propertyTax.fairMarketRatio;
  const isJoint = input.ownership === 'joint';
  const shareA = isJoint ? Math.min(Math.max(input.shareA ?? 0.5, 0), 1) : 1;
  const shareB = 1 - shareA;

  // 그 외 납세의무자: 4억 + 5억 × 거주주택가액 ÷ 주택가액 합계 (주택 1채 기준이므로 거주 9억, 비거주 4억)
  const otherDeduction =
    c.otherDeductionBase + (input.residing ? c.otherDeductionResidingExtra : 0);

  let single: ComprehensiveTaxResult | null = null;
  let jointA: ComprehensiveTaxResult | null = null;
  let jointB: ComprehensiveTaxResult | null = null;

  // (가) 1인을 납세의무자로: 단독명의, 또는 1세대 1주택인 부부 공동명의 특례
  if (!isJoint || input.oneHouse) {
    // 공동명의 특례의 납세의무자는 지분이 큰 사람(같으면 A)
    const payerBirth =
      isJoint && shareB > shareA ? input.birthDateB || '' : input.birthDateA;
    single = calculateForPayer(
      input,
      {
        price: input.publicPrice,
        threshold: input.oneHouse ? c.oneHouseThreshold : c.otherThreshold,
        deduction: input.oneHouse
          ? input.residing
            ? c.oneHouseDeductionResiding
            : c.oneHouseDeductionNotResiding
          : otherDeduction,
        withCredits: input.oneHouse,
        birthDate: payerBirth,
        propertyTaxRatio: ratio,
      },
      params,
    );
  }

  // (나) 부부 각자 과세 (세액공제 없음)
  if (isJoint) {
    const deduction = input.oneHouse
      ? input.residing
        ? c.jointDeductionResiding
        : c.jointDeductionNotResiding
      : otherDeduction;
    const forShare = (share: number, birthDate: string) =>
      calculateForPayer(
        input,
        {
          price: input.publicPrice * share,
          threshold: c.otherThreshold,
          deduction,
          withCredits: false,
          birthDate,
          propertyTaxRatio: ratio,
        },
        params,
      );
    jointA = forShare(shareA, input.birthDateA);
    jointB = forShare(shareB, input.birthDateB || '');
  }

  const jointTotal = jointA && jointB ? jointA.total + jointB.total : null;

  let appliedMethod: HoldingTaxResult['appliedMethod'] = 'single';
  let comprehensiveTotal = single ? single.total : 0;
  if (isJoint && jointTotal !== null) {
    if (single && single.total <= jointTotal) {
      appliedMethod = 'special';
      comprehensiveTotal = single.total;
    } else {
      appliedMethod = 'separate';
      comprehensiveTotal = jointTotal;
    }
  }

  return {
    propertyTax,
    single,
    jointA,
    jointB,
    jointTotal,
    appliedMethod,
    comprehensiveTotal,
    total: propertyTax.total + comprehensiveTotal,
  };
}

/** 입력값 점검. 비어 있으면 계산 결과를 보여 줍니다. */
export function validateHoldingTaxInput(input: HoldingTaxInput): string[] {
  const errors: string[] = [];
  if (!(input.publicPrice > 0)) errors.push('공시가격을 입력해 주세요.');
  if (input.oneHouse) {
    if (!parseDate(input.acquisitionDate)) {
      errors.push('취득일을 입력해 주세요. (보유기간 세액공제 계산에 필요)');
    }
    if (!parseDate(input.birthDateA)) {
      errors.push('소유자 생년월일을 입력해 주세요. (연령 세액공제 계산에 필요)');
    }
  }
  if (input.ownership === 'joint') {
    const share = input.shareA;
    if (share === undefined || !(share > 0 && share < 1)) {
      errors.push('공동명의 지분율은 0보다 크고 100%보다 작게 입력해 주세요.');
    }
    if (input.oneHouse && !parseDate(input.birthDateB || '')) {
      errors.push('배우자 생년월일을 입력해 주세요.');
    }
  }
  return errors;
}
