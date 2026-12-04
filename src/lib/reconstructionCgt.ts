/**
 * 재건축·재개발 양도소득세 계산 로직 (2027년까지 양도분)
 *
 * 화면과 분리된 순수 계산 함수입니다. 산식은 엑셀
 * 「재건축·재개발 양도소득세 계산 모델」의 현행 열을 그대로 옮긴 것이며,
 * scripts/test-calculator.ts 가 엑셀 결과와 원 단위까지 일치하는지 검증합니다.
 *
 *   house              원조합원 종전주택 양도            (엑셀 S1)
 *   right              원조합원 입주권 양도, 납부·수령   (엑셀 S4)
 *   newHouse           원조합원 신축주택 양도  납부 → S3, 수령 → S7
 *   successorNewHouse  승계조합원 신축주택 양도, 납부·수령 (엑셀 S5)
 *   settlement         수령한 청산금의 양도세            (엑셀 S6 + 세액감면)
 *
 * 세율·공제율 등 숫자는 src/data/capitalGainsTaxParams.ts 에 있습니다.
 */
import { CGT_PARAMS, CgtParams } from '../data/capitalGainsTaxParams';

export type Scenario = 'house' | 'right' | 'newHouse' | 'successorNewHouse' | 'settlement';
export type SettlementType = 'paid' | 'received';

export interface CgtInput {
  scenario: Scenario;
  /** 1세대1주택 비과세 적용 여부 (사용자가 직접 선택) */
  exemption: boolean;
  /** 양도일 (잔금일). 청산금은 소유권이전고시일 다음 날 (YYYY-MM-DD) */
  transferDate: string;
  /** 양도가액. 청산금 계산에서는 쓰지 않음(수령한 청산금이 양도가액) */
  transferPrice: number;
  /** 양도 관련 필요경비 */
  transferExpenses: number;

  // ── 원조합원 공통 (house / right / newHouse / settlement)
  /** 종전주택 취득일 */
  acquisitionDate?: string;
  /** 종전주택 취득가액 */
  acquisitionPrice?: number;
  /** 취득 관련 필요경비 */
  acquisitionExpenses?: number;
  /** 종전주택 거주기간 (년, 소수 가능) */
  residenceYears?: number;
  /** 관리처분계획인가일 — right / newHouse */
  dispositionDate?: string;
  /** 종전자산 평가액(권리가액). 승계조합원은 승계한 권리가액 */
  assessedValue?: number;

  // ── 청산금
  /** 청산금 구분 — right / newHouse / successorNewHouse */
  settlementType?: SettlementType;
  /** 실제 납부했거나 수령한 청산금. settlement 에서는 수령한 청산금 */
  settlementAmount?: number;

  // ── 신축주택
  /** 신축주택 입주 후 거주기간 (년) — newHouse / successorNewHouse */
  newResidenceYears?: number;
  /** 신축주택 원시취득세 등 필요경비 — newHouse / successorNewHouse */
  newAcquisitionTax?: number;

  // ── 승계조합원 (successorNewHouse)
  /** 입주권 매수가액 (프리미엄 포함) */
  rightPurchasePrice?: number;
  /** 입주권 취득 필요경비 */
  rightPurchaseExpenses?: number;
  /** 준공일 (신축주택 취득일) */
  completionDate?: string;

  // ── 청산금 세액감면 (settlement)
  /** 세액감면 적용 여부 (사용자가 직접 선택) */
  reductionApplied?: boolean;
  /** 감면율 (예: 0.1) */
  reductionRate?: number;
}

export type DeductionTable = '표2' | '표1' | '없음';

export interface DeductionPart {
  label: string;
  /** 공제 대상 양도차익 */
  targetGain: number;
  holdingYears: number;
  residenceYears: number;
  table: DeductionTable;
  holdingRate: number;
  residenceRate: number;
  totalRate: number;
  /** 고가주택 안분 전 공제액 */
  amount: number;
}

export interface CgtResult {
  scenario: Scenario;
  exemption: boolean;
  settlementType?: SettlementType;
  /** 관리처분인가 전 양도차익 (원조합원 입주권·신축) */
  preDispositionGain?: number;
  /** 관리처분인가 후 양도차익 (원조합원 입주권·신축) */
  postDispositionGain?: number;
  /** 신축주택 취득가액·필요경비 합계 (승계조합원) */
  successorCost?: number;
  /** 청산금 수령분에 대응해 차감한 취득가액 (승계조합원·수령) */
  successorCostReduction?: number;
  /** 청산금 비율 = 수령액 / 권리가액 (청산금) */
  settlementRatio?: number;
  /** 전체 양도차익 */
  totalGain: number;
  /** 고가주택 판정 기준금액 (양도가액, 청산금은 권리가액) */
  thresholdBasis: number;
  /** 전액 비과세 여부 (비과세 적용 + 기준금액 12억 이하) */
  fullyExempt: boolean;
  /** 과세비율 */
  taxableRatio: number;
  /** 과세대상 양도차익 */
  taxableGain: number;
  deductionParts: DeductionPart[];
  /** 장기보유특별공제액 (고가주택 안분 전) */
  longTermDeductionBeforeRatio: number;
  /** 장기보유특별공제액 (안분 후, 실제 공제액) */
  longTermDeduction: number;
  /** 양도소득금액 */
  income: number;
  basicDeduction: number;
  expandedBasicDeductionApplied: boolean;
  /** 과세표준 */
  taxBase: number;
  /** 기본세율 */
  taxRate: number;
  /** 누진공제 */
  progressiveDeduction: number;
  /** 기본세율로 계산한 세액 */
  basicRateTax: number;
  /** 단기 보유 세율 판정에 쓴 보유기간 (적용 대상이 아니면 null) */
  shortTermHoldingYears: number | null;
  /** 단기 보유 세율 (해당 없으면 0) */
  shortTermRate: number;
  /** 단기 보유 세율로 계산한 세액 */
  shortTermTax: number;
  /** 산출세액 (양도소득세, 감면 전) */
  incomeTax: number;
  /** 세액감면 적용 여부 */
  reductionApplied: boolean;
  reductionRate: number;
  /** 한도 적용 전 감면세액 */
  reductionBeforeCap: number;
  /** 감면세액 (한도 적용 후) */
  taxReduction: number;
  /** 감면 후 양도소득세 */
  incomeTaxAfterReduction: number;
  /** 농어촌특별세 (감면세액 기준) */
  ruralSpecialTax: number;
  /** 지방소득세 */
  localTax: number;
  /** 총 부담세액 */
  totalTax: number;
  /** 세후 순현금 */
  netCash: number;
  /** 계산은 하되 확인이 필요한 사항 */
  warnings: string[];
}

function parseDate(value: string): { y: number; m: number; d: number } | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value || '');
  if (!match) return null;
  const y = Number(match[1]);
  const m = Number(match[2]);
  const d = Number(match[3]);
  const date = new Date(Date.UTC(y, m - 1, d));
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d) {
    return null;
  }
  return { y, m, d };
}

/** 두 날짜 사이의 만 연수 (엑셀 DATEDIF(시작, 종료, "Y") 와 동일, 연 단위 절사) */
export function fullYearsBetween(start: string, end: string): number {
  const s = parseDate(start);
  const e = parseDate(end);
  if (!s || !e) return 0;
  let years = e.y - s.y;
  if (e.m < s.m || (e.m === s.m && e.d < s.d)) years -= 1;
  return Math.max(years, 0);
}

/** 두 날짜 사이의 만 개월수 (엑셀 DATEDIF(시작, 종료, "M") 와 동일) */
function fullMonthsBetween(start: string, end: string): number {
  const s = parseDate(start);
  const e = parseDate(end);
  if (!s || !e) return 0;
  let months = (e.y - s.y) * 12 + (e.m - s.m);
  if (e.d < s.d) months -= 1;
  return Math.max(months, 0);
}

function findBracket(taxBase: number, params: CgtParams) {
  // 엑셀: MATCH(MAX(과세표준-1, 0), 초과기준, 1) — 경계값은 아래 구간에 속함
  const lookup = Math.max(taxBase - 1, 0);
  let found = params.brackets[0];
  for (const bracket of params.brackets) {
    if (bracket.over <= lookup) found = bracket;
  }
  return found;
}

function buildDeductionPart(
  label: string,
  targetGain: number,
  holdingYears: number,
  residenceYears: number,
  exemption: boolean,
  params: CgtParams,
): DeductionPart {
  const { table1, table2 } = params;

  let table: DeductionTable = '없음';
  if (
    exemption &&
    holdingYears >= table2.minHoldingYears &&
    residenceYears >= table2.minResidenceYears
  ) {
    table = '표2';
  } else if (holdingYears >= table1.minHoldingYears) {
    table = '표1';
  }

  let holdingRate = 0;
  let residenceRate = 0;
  if (table === '표2') {
    holdingRate = Math.min(
      Math.floor(holdingYears) * table2.holdingRatePerYear,
      table2.holdingMaxRate,
    );
    residenceRate =
      residenceYears < 3
        ? table2.shortResidenceRate
        : Math.min(
            Math.floor(residenceYears) * table2.residenceRatePerYear,
            table2.residenceMaxRate,
          );
  } else if (table === '표1') {
    holdingRate = Math.min(Math.floor(holdingYears) * table1.ratePerYear, table1.maxRate);
  }

  const totalRate = Math.min(holdingRate + residenceRate, table2.totalMaxRate);
  return {
    label,
    targetGain,
    holdingYears,
    residenceYears,
    table,
    holdingRate,
    residenceRate,
    totalRate,
    amount: targetGain * totalRate,
  };
}

/** 시나리오별로 달라지는 부분 (양도차익·공제 대상·기간) */
interface GainStage {
  preDispositionGain?: number;
  postDispositionGain?: number;
  successorCost?: number;
  successorCostReduction?: number;
  settlementRatio?: number;
  totalGain: number;
  deductionParts: DeductionPart[];
  /** 고가주택 판정·확대 기본공제 금액 요건의 기준금액 */
  thresholdBasis: number;
  /** 확대 기본공제 거주 요건 판정에 쓰는 거주기간 */
  residenceForBasicDeduction: number;
  /** 단기 보유 세율 판정용 보유기간. null 이면 단기 세율을 적용하지 않음 */
  shortTermHoldingYears: number | null;
  /** 세후 순현금의 출발 금액 (양도가액 또는 수령 청산금) */
  cashIn: number;
  /** 세액·양도 필요경비 외에 추가로 빼는 금액 */
  extraCashOut: number;
  warnings: string[];
}

function buildGainStage(input: CgtInput, params: CgtParams): GainStage {
  const { scenario, exemption, transferDate, transferPrice, transferExpenses } = input;
  const acquisitionDate = input.acquisitionDate || '';
  const acquisitionPrice = input.acquisitionPrice || 0;
  const acquisitionExpenses = input.acquisitionExpenses || 0;
  const residenceYears = input.residenceYears || 0;
  const dispositionDate = input.dispositionDate || '';
  const assessedValue = input.assessedValue || 0;
  const settlementAmount = input.settlementAmount || 0;
  const paid = input.settlementType === 'received' ? 0 : settlementAmount;
  const received = input.settlementType === 'received' ? settlementAmount : 0;
  const newResidenceYears = input.newResidenceYears || 0;
  const newAcquisitionTax = input.newAcquisitionTax || 0;

  if (scenario === 'house') {
    // S1: 장특공제는 전체 양도차익에 적용
    const totalGain = transferPrice - acquisitionPrice - acquisitionExpenses - transferExpenses;
    return {
      totalGain,
      deductionParts: [
        buildDeductionPart(
          '주택 양도차익',
          Math.max(totalGain, 0),
          fullYearsBetween(acquisitionDate, transferDate),
          residenceYears,
          exemption,
          params,
        ),
      ],
      thresholdBasis: transferPrice,
      residenceForBasicDeduction: residenceYears,
      shortTermHoldingYears: null,
      cashIn: transferPrice,
      extraCashOut: 0,
      warnings: [],
    };
  }

  if (scenario === 'right') {
    // S4: 장특공제는 관리처분인가 전 양도차익에만 (시행령 §166①)
    const receivedFactor =
      received > 0 && assessedValue > 0 ? (assessedValue - received) / assessedValue : 1;
    const preDispositionGain =
      (assessedValue - acquisitionPrice - acquisitionExpenses) * receivedFactor;
    const postDispositionGain =
      transferPrice - (assessedValue + paid - received) - transferExpenses;
    const totalGain = preDispositionGain + postDispositionGain;
    return {
      preDispositionGain,
      postDispositionGain,
      totalGain,
      deductionParts: [
        buildDeductionPart(
          '관리처분인가 전 양도차익',
          // 인가 후 차익이 음수면 전체 양도차익을 한도로 공제 대상 산정
          Math.max(Math.min(preDispositionGain, totalGain), 0),
          // 공제용 보유기간 = 취득일 ~ 관리처분인가일 (시행령 §166⑤1호)
          fullYearsBetween(acquisitionDate, dispositionDate),
          residenceYears,
          exemption,
          params,
        ),
      ],
      thresholdBasis: transferPrice,
      residenceForBasicDeduction: residenceYears,
      // 세율용 보유기간 = 종전주택 취득일 ~ 양도일
      shortTermHoldingYears: fullYearsBetween(acquisitionDate, transferDate),
      cashIn: transferPrice,
      extraCashOut: paid,
      warnings: [],
    };
  }

  if (scenario === 'newHouse' && input.settlementType === 'received') {
    // S7: 청산금 수령분 차익은 청산금 양도세로 따로 과세되므로 제외 (시행령 §166①2호)
    const remainRatio =
      assessedValue > 0 ? Math.max((assessedValue - received) / assessedValue, 0) : 1;
    const preDispositionGain =
      (assessedValue - acquisitionPrice - acquisitionExpenses) * remainRatio;
    const postDispositionGain =
      transferPrice - (assessedValue - received) - transferExpenses - newAcquisitionTax;
    const totalGain = preDispositionGain + postDispositionGain;
    const holdingYears = fullYearsBetween(acquisitionDate, transferDate);
    const totalResidence = residenceYears + newResidenceYears;
    return {
      preDispositionGain,
      postDispositionGain,
      totalGain,
      deductionParts: [
        buildDeductionPart(
          '전체 양도차익',
          Math.max(totalGain, 0),
          holdingYears,
          totalResidence,
          exemption,
          params,
        ),
      ],
      thresholdBasis: transferPrice,
      residenceForBasicDeduction: totalResidence,
      shortTermHoldingYears: holdingYears,
      cashIn: transferPrice,
      extraCashOut: newAcquisitionTax,
      warnings: [],
    };
  }

  if (scenario === 'newHouse') {
    // S3: 기존건물분과 청산금납부분으로 나눠 장특공제 (시행령 §166②1호)
    const preDispositionGain = assessedValue - acquisitionPrice - acquisitionExpenses;
    const postDispositionGain =
      transferPrice - (assessedValue + paid) - transferExpenses - newAcquisitionTax;
    const totalGain = preDispositionGain + postDispositionGain;

    const denominator = assessedValue + paid;
    const liquidationGain = denominator === 0 ? 0 : (postDispositionGain * paid) / denominator;
    const existingGain =
      denominator === 0
        ? preDispositionGain
        : (postDispositionGain * assessedValue) / denominator + preDispositionGain;

    const existingResidence = residenceYears + newResidenceYears;
    const liquidationResidence =
      params.liquidationResidenceMode === 'combined' ? existingResidence : newResidenceYears;

    return {
      preDispositionGain,
      postDispositionGain,
      totalGain,
      deductionParts: [
        buildDeductionPart(
          '기존건물분 양도차익',
          Math.max(existingGain, 0),
          // 보유기간 (시행령 §166⑤2호): 종전 취득일 ~ 양도일
          fullYearsBetween(acquisitionDate, transferDate),
          existingResidence,
          exemption,
          params,
        ),
        buildDeductionPart(
          '청산금납부분 양도차익',
          Math.max(liquidationGain, 0),
          // 관리처분인가일 ~ 양도일
          fullYearsBetween(dispositionDate, transferDate),
          liquidationResidence,
          exemption,
          params,
        ),
      ],
      thresholdBasis: transferPrice,
      residenceForBasicDeduction: existingResidence,
      shortTermHoldingYears: null,
      cashIn: transferPrice,
      extraCashOut: paid + newAcquisitionTax,
      warnings: [],
    };
  }

  if (scenario === 'successorNewHouse') {
    // S5: 승계조합원의 주택 취득일은 준공일. 보유·거주·세율 모두 준공일부터 계산
    const purchasePrice = input.rightPurchasePrice || 0;
    const purchaseExpenses = input.rightPurchaseExpenses || 0;
    const completionDate = input.completionDate || '';

    let successorCostReduction = 0;
    if (received > 0) {
      successorCostReduction =
        params.successorReceivedCostMode === 'ratio'
          ? assessedValue > 0
            ? (purchasePrice + purchaseExpenses) * Math.min(received / assessedValue, 1)
            : 0
          : received;
    }
    const successorCost =
      purchasePrice + purchaseExpenses + paid - successorCostReduction + newAcquisitionTax;
    const totalGain = transferPrice - successorCost - transferExpenses;
    const holdingYears = fullYearsBetween(completionDate, transferDate);

    const warnings: string[] = [];
    if (exemption && holdingYears < 2) {
      warnings.push(
        '준공일부터 양도일까지 보유기간이 2년 미만입니다. 승계조합원은 준공 후 2년 이상 보유해야 1세대 1주택 비과세가 가능하므로 "미적용"으로 계산해 보세요.',
      );
    }
    if (newResidenceYears > fullMonthsBetween(completionDate, transferDate) / 12) {
      warnings.push('신축주택 거주기간이 준공 후 보유기간보다 깁니다. 입력값을 확인해 주세요.');
    }

    return {
      successorCost,
      successorCostReduction,
      totalGain,
      deductionParts: [
        buildDeductionPart(
          '전체 양도차익',
          Math.max(totalGain, 0),
          holdingYears,
          newResidenceYears,
          exemption,
          params,
        ),
      ],
      thresholdBasis: transferPrice,
      residenceForBasicDeduction: newResidenceYears,
      shortTermHoldingYears: holdingYears,
      cashIn: transferPrice,
      extraCashOut: 0,
      warnings,
    };
  }

  // settlement — S6: 청산금 수령 = 종전주택 일부의 유상양도. 고가주택 판정은 권리가액 기준
  const settlementRatio = assessedValue > 0 ? Math.min(settlementAmount / assessedValue, 1) : 0;
  const totalGain =
    (assessedValue - acquisitionPrice - acquisitionExpenses) * settlementRatio - transferExpenses;
  const holdingYears = fullYearsBetween(acquisitionDate, transferDate);
  return {
    settlementRatio,
    totalGain,
    deductionParts: [
      buildDeductionPart(
        '청산금 양도차익',
        Math.max(totalGain, 0),
        holdingYears,
        residenceYears,
        exemption,
        params,
      ),
    ],
    thresholdBasis: assessedValue,
    residenceForBasicDeduction: residenceYears,
    shortTermHoldingYears: holdingYears,
    cashIn: settlementAmount,
    extraCashOut: 0,
    warnings: [],
  };
}

/**
 * 양도소득세 계산.
 * 양도일 범위(2027년까지) 등 입력값 점검은 validateCgtInput 에서 따로 합니다.
 */
export function calculateCgt(input: CgtInput, params: CgtParams = CGT_PARAMS): CgtResult {
  const { scenario, exemption, transferDate, transferExpenses } = input;
  const stage = buildGainStage(input, params);
  const { totalGain, deductionParts, thresholdBasis } = stage;

  // 과세 판정: 비과세 적용 시 12억 초과분만 과세 (시행령 §160①), 미적용 시 전액 과세
  const fullyExempt = exemption && thresholdBasis <= params.highPriceThreshold;
  let taxableRatio = 1;
  if (exemption) {
    taxableRatio = fullyExempt
      ? 0
      : (thresholdBasis - params.highPriceThreshold) / thresholdBasis;
  }
  const taxableGain = totalGain * taxableRatio;

  const longTermDeductionBeforeRatio = deductionParts.reduce((sum, part) => sum + part.amount, 0);
  const longTermDeduction = longTermDeductionBeforeRatio * taxableRatio;
  const income = Math.max(taxableGain - longTermDeduction, 0);

  const expanded = params.expandedBasicDeduction;
  const expandedBasicDeductionApplied =
    exemption &&
    expanded.enabled &&
    transferDate >= expanded.effectiveFrom &&
    stage.residenceForBasicDeduction >= expanded.minResidenceYears &&
    thresholdBasis <= expanded.maxTransferPrice;
  const basicDeduction = expandedBasicDeductionApplied ? expanded.amount : params.basicDeduction;

  const taxBase = Math.max(income - basicDeduction, 0);
  const bracket = findBracket(taxBase, params);
  const basicRateTax = Math.max(taxBase * bracket.rate - bracket.deduction, 0);

  // 단기 보유 세율 (§104①2·3호): 기본세율 세액과 비교해 큰 금액
  let shortTermRate = 0;
  if (stage.shortTermHoldingYears !== null) {
    if (stage.shortTermHoldingYears < 1) shortTermRate = params.shortTermRates.underOneYear;
    else if (stage.shortTermHoldingYears < 2) shortTermRate = params.shortTermRates.underTwoYears;
  }
  const shortTermTax = taxBase * shortTermRate;

  const incomeTax = fullyExempt ? 0 : Math.max(basicRateTax, shortTermTax);

  // 세액감면 (청산금만, 사용자가 직접 선택)
  const reductionApplied = scenario === 'settlement' && Boolean(input.reductionApplied);
  const reductionRate = reductionApplied ? input.reductionRate || 0 : 0;
  const reductionBeforeCap = incomeTax * reductionRate;
  const taxReduction = Math.min(reductionBeforeCap, params.settlementReduction.cap);
  const incomeTaxAfterReduction = incomeTax - taxReduction;
  const ruralSpecialTax = taxReduction * params.settlementReduction.ruralSpecialTaxRate;

  const localTax = incomeTaxAfterReduction * params.localIncomeTaxRate;
  const totalTax = incomeTaxAfterReduction + localTax + ruralSpecialTax;
  const netCash = stage.cashIn - totalTax - transferExpenses - stage.extraCashOut;

  return {
    scenario,
    exemption,
    settlementType: input.settlementType,
    preDispositionGain: stage.preDispositionGain,
    postDispositionGain: stage.postDispositionGain,
    successorCost: stage.successorCost,
    successorCostReduction: stage.successorCostReduction,
    settlementRatio: stage.settlementRatio,
    totalGain,
    thresholdBasis,
    fullyExempt,
    taxableRatio,
    taxableGain,
    deductionParts,
    longTermDeductionBeforeRatio,
    longTermDeduction,
    income,
    basicDeduction,
    expandedBasicDeductionApplied,
    taxBase,
    taxRate: bracket.rate,
    progressiveDeduction: bracket.deduction,
    basicRateTax,
    shortTermHoldingYears: stage.shortTermHoldingYears,
    shortTermRate,
    shortTermTax,
    incomeTax,
    reductionApplied,
    reductionRate,
    reductionBeforeCap,
    taxReduction,
    incomeTaxAfterReduction,
    ruralSpecialTax,
    localTax,
    totalTax,
    netCash,
    warnings: stage.warnings,
  };
}

export interface CgtValidation {
  /** 계산을 막는 오류 (입력 누락·순서 오류) */
  errors: string[];
  /** 계산 범위를 벗어나 상담이 필요한 경우의 안내 */
  outOfScope: string | null;
}

/** 입력값 점검. errors 가 비어 있고 outOfScope 가 null 이어야 계산 결과를 보여 줍니다. */
export function validateCgtInput(
  input: CgtInput,
  params: CgtParams = CGT_PARAMS,
): CgtValidation {
  const errors: string[] = [];
  const { scenario } = input;
  const isSuccessor = scenario === 'successorNewHouse';
  const isSettlement = scenario === 'settlement';
  const needsDisposition = scenario === 'right' || scenario === 'newHouse';
  const received = input.settlementType === 'received';
  const transferLabel = isSettlement ? '청산금 양도일' : '양도일';

  if (!parseDate(input.transferDate)) errors.push(`${transferLabel}을 입력해 주세요.`);
  if (!isSettlement && !(input.transferPrice > 0)) errors.push('양도가액을 입력해 주세요.');

  if (isSuccessor) {
    if (!(input.rightPurchasePrice && input.rightPurchasePrice > 0)) {
      errors.push('입주권 매수가액을 입력해 주세요.');
    }
    if (!parseDate(input.completionDate || '')) errors.push('준공일을 입력해 주세요.');
    if (received && !((input.assessedValue || 0) > 0)) {
      errors.push('청산금을 수령한 경우 승계한 권리가액을 입력해 주세요.');
    }
  } else {
    if (!parseDate(input.acquisitionDate || '')) errors.push('종전주택 취득일을 입력해 주세요.');
    if (!((input.acquisitionPrice || 0) > 0)) errors.push('취득가액을 입력해 주세요.');
    if (needsDisposition && !parseDate(input.dispositionDate || '')) {
      errors.push('관리처분계획인가일을 입력해 주세요.');
    }
    if ((needsDisposition || isSettlement) && !((input.assessedValue || 0) > 0)) {
      errors.push('종전자산 평가액(권리가액)을 입력해 주세요.');
    }
    if (isSettlement && !((input.settlementAmount || 0) > 0)) {
      errors.push('수령한 청산금을 입력해 주세요.');
    }
  }

  if (errors.length === 0) {
    if (isSuccessor) {
      if (input.transferDate <= (input.completionDate || '')) {
        errors.push(
          '양도일이 준공일과 같거나 빠릅니다. 준공 전 양도는 입주권 양도이므로 이 계산의 대상이 아닙니다.',
        );
      }
    } else {
      const acquisitionDate = input.acquisitionDate || '';
      if (input.transferDate < acquisitionDate) {
        errors.push(`${transferLabel}이 취득일보다 빠릅니다. 날짜를 확인해 주세요.`);
      }
      if (needsDisposition) {
        const disposition = input.dispositionDate || '';
        if (disposition < acquisitionDate) {
          errors.push(
            '관리처분계획인가일이 취득일보다 빠릅니다. 인가 후에 취득했다면 승계조합원에 해당합니다.',
          );
        }
        if (input.transferDate < disposition) {
          errors.push(
            '양도일이 관리처분계획인가일보다 빠릅니다. 인가 전 양도라면 "종전주택"을 선택해 주세요.',
          );
        }
      }
      if (
        (received || isSettlement) &&
        (input.settlementAmount || 0) > (input.assessedValue || 0)
      ) {
        errors.push('수령한 청산금이 권리가액보다 큽니다. 금액을 확인해 주세요.');
      }
    }
  }

  let outOfScope: string | null = null;
  if (errors.length === 0 && input.transferDate > params.lastSupportedTransferDate) {
    outOfScope =
      '이 계산기는 2027년 12월 31일까지의 양도분만 계산합니다. 2028년 이후 양도분은 세법 개정안에 따라 장기보유특별공제 등이 달라질 수 있으므로 상담을 통해 확인해 주세요.';
  }

  return { errors, outOfScope };
}
