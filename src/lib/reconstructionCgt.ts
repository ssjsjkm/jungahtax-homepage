/**
 * 재건축·재개발 양도소득세 계산 로직 (원조합원, 2027년까지 양도분)
 *
 * 화면과 분리된 순수 계산 함수입니다. 산식은 엑셀
 * 「재건축·재개발 양도소득세 계산 모델」의 현행 열(S1·S2·S3 시트)을 그대로 옮긴 것이며,
 * scripts/test-calculator.ts 가 엑셀 결과와 원 단위까지 일치하는지 검증합니다.
 *
 * 세율·공제율 등 숫자는 src/data/capitalGainsTaxParams.ts 에 있습니다.
 */
import { CGT_PARAMS, CgtParams } from '../data/capitalGainsTaxParams';

export type Scenario = 'house' | 'right' | 'newHouse';

export const SCENARIO_LABELS: Record<Scenario, string> = {
  house: '관리처분인가 전 — 주택으로 양도',
  right: '관리처분인가 후 — 조합원입주권으로 양도',
  newHouse: '준공 후 — 신축주택으로 양도',
};

export interface CgtInput {
  scenario: Scenario;
  /** 1세대1주택 비과세 적용 여부 (사용자가 직접 선택) */
  exemption: boolean;
  /** 종전주택 취득일 (YYYY-MM-DD) */
  acquisitionDate: string;
  /** 종전주택 취득가액 */
  acquisitionPrice: number;
  /** 취득 관련 필요경비 (취득세·중개보수·자본적지출) */
  acquisitionExpenses: number;
  /** 양도일 (잔금일, YYYY-MM-DD) */
  transferDate: string;
  /** 양도가액 (양도인이 실제 수수하는 금액) */
  transferPrice: number;
  /** 양도 관련 필요경비 (중개보수 등) */
  transferExpenses: number;
  /** 종전주택 거주기간 (년, 소수 가능) */
  residenceYears: number;
  /** 관리처분계획인가일 — 입주권·준공 후 양도 */
  dispositionDate?: string;
  /** 종전자산 평가액(권리가액) — 입주권·준공 후 양도 */
  assessedValue?: number;
  /** 양도인이 실제 납부한 청산금(분담금) — 입주권·준공 후 양도 */
  paidContribution?: number;
  /** 신축주택 입주 후 거주기간 (년) — 준공 후 양도 */
  newResidenceYears?: number;
  /** 신축주택 원시취득세 등 필요경비 — 준공 후 양도 */
  newAcquisitionTax?: number;
}

export type DeductionTable = '표2' | '표1' | '없음';

export interface DeductionPart {
  /** 구분 이름 */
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
  /** 관리처분인가 전 양도차익 (입주권·준공 후) */
  preDispositionGain?: number;
  /** 관리처분인가 후 양도차익 (입주권·준공 후) */
  postDispositionGain?: number;
  /** 전체 양도차익 */
  totalGain: number;
  /** 전액 비과세 여부 (비과세 적용 + 양도가액 12억 이하) */
  fullyExempt: boolean;
  /** 과세비율 (비과세 적용 시 12억 초과분 비율, 미적용 시 1) */
  taxableRatio: number;
  /** 과세대상 양도차익 */
  taxableGain: number;
  /** 장기보유특별공제 구분별 내역 */
  deductionParts: DeductionPart[];
  /** 장기보유특별공제액 (고가주택 안분 전) */
  longTermDeductionBeforeRatio: number;
  /** 장기보유특별공제액 (안분 후, 실제 공제액) */
  longTermDeduction: number;
  /** 양도소득금액 */
  income: number;
  /** 기본공제 */
  basicDeduction: number;
  /** 확대 기본공제 적용 여부 */
  expandedBasicDeductionApplied: boolean;
  /** 과세표준 */
  taxBase: number;
  /** 적용 세율 */
  taxRate: number;
  /** 누진공제 */
  progressiveDeduction: number;
  /** 산출세액 (양도소득세) */
  incomeTax: number;
  /** 지방소득세 */
  localTax: number;
  /** 총 부담세액 */
  totalTax: number;
  /** 세후 순현금 */
  netCash: number;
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

/**
 * 양도소득세 계산.
 * 양도일 범위(2027년까지) 등 입력값 점검은 validateCgtInput 에서 따로 합니다.
 */
export function calculateCgt(input: CgtInput, params: CgtParams = CGT_PARAMS): CgtResult {
  const {
    scenario,
    exemption,
    acquisitionDate,
    acquisitionPrice,
    acquisitionExpenses,
    transferDate,
    transferPrice,
    transferExpenses,
    residenceYears,
  } = input;
  const dispositionDate = input.dispositionDate || '';
  const assessedValue = input.assessedValue || 0;
  const paidContribution = input.paidContribution || 0;
  const newResidenceYears = input.newResidenceYears || 0;
  const newAcquisitionTax = input.newAcquisitionTax || 0;

  let preDispositionGain: number | undefined;
  let postDispositionGain: number | undefined;
  let totalGain: number;
  let deductionParts: DeductionPart[];
  /** 확대 기본공제 판정에 쓰는 거주기간 */
  let residenceForBasicDeduction: number;
  /** 세후 순현금 계산 시 양도가액에서 추가로 빼는 금액 */
  let extraCashOut = 0;

  if (scenario === 'house') {
    // S1: 장특공제는 전체 양도차익에 적용
    totalGain = transferPrice - acquisitionPrice - acquisitionExpenses - transferExpenses;
    const holdingYears = fullYearsBetween(acquisitionDate, transferDate);
    deductionParts = [
      buildDeductionPart(
        '주택 양도차익',
        Math.max(totalGain, 0),
        holdingYears,
        residenceYears,
        exemption,
        params,
      ),
    ];
    residenceForBasicDeduction = residenceYears;
  } else if (scenario === 'right') {
    // S2: 장특공제는 관리처분인가 전 양도차익에만 적용 (시행령 §166①1호)
    preDispositionGain = assessedValue - acquisitionPrice - acquisitionExpenses;
    postDispositionGain = transferPrice - (assessedValue + paidContribution) - transferExpenses;
    totalGain = preDispositionGain + postDispositionGain;
    // 보유기간 = 취득일 ~ 관리처분인가일 (시행령 §166⑤1호)
    const holdingYears = fullYearsBetween(acquisitionDate, dispositionDate);
    // 인가 후 차익이 음수면 전체 양도차익을 한도로 공제 대상 산정
    const targetGain = Math.max(Math.min(preDispositionGain, totalGain), 0);
    deductionParts = [
      buildDeductionPart(
        '관리처분인가 전 양도차익',
        targetGain,
        holdingYears,
        residenceYears,
        exemption,
        params,
      ),
    ];
    residenceForBasicDeduction = residenceYears;
    extraCashOut = paidContribution;
  } else {
    // S3: 기존건물분과 청산금납부분으로 나눠 장특공제 (시행령 §166②1호)
    preDispositionGain = assessedValue - acquisitionPrice - acquisitionExpenses;
    postDispositionGain =
      transferPrice - (assessedValue + paidContribution) - transferExpenses - newAcquisitionTax;
    totalGain = preDispositionGain + postDispositionGain;

    const denominator = assessedValue + paidContribution;
    const liquidationGain =
      denominator === 0 ? 0 : (postDispositionGain * paidContribution) / denominator;
    const existingGain =
      denominator === 0
        ? preDispositionGain
        : (postDispositionGain * assessedValue) / denominator + preDispositionGain;

    // 보유기간 (시행령 §166⑤2호): 기존건물분 = 종전 취득일~양도일, 청산금납부분 = 관처일~양도일
    const existingHolding = fullYearsBetween(acquisitionDate, transferDate);
    const liquidationHolding = fullYearsBetween(dispositionDate, transferDate);
    const existingResidence = residenceYears + newResidenceYears;
    const liquidationResidence =
      params.liquidationResidenceMode === 'combined' ? existingResidence : newResidenceYears;

    deductionParts = [
      buildDeductionPart(
        '기존건물분 양도차익',
        Math.max(existingGain, 0),
        existingHolding,
        existingResidence,
        exemption,
        params,
      ),
      buildDeductionPart(
        '청산금납부분 양도차익',
        Math.max(liquidationGain, 0),
        liquidationHolding,
        liquidationResidence,
        exemption,
        params,
      ),
    ];
    residenceForBasicDeduction = existingResidence;
    extraCashOut = paidContribution + newAcquisitionTax;
  }

  // 과세 판정: 비과세 적용 시 12억 초과분만 과세 (시행령 §160①), 미적용 시 전액 과세
  const fullyExempt = exemption && transferPrice <= params.highPriceThreshold;
  let taxableRatio = 1;
  if (exemption) {
    taxableRatio = fullyExempt
      ? 0
      : (transferPrice - params.highPriceThreshold) / transferPrice;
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
    residenceForBasicDeduction >= expanded.minResidenceYears &&
    transferPrice <= expanded.maxTransferPrice;
  const basicDeduction = expandedBasicDeductionApplied ? expanded.amount : params.basicDeduction;

  const taxBase = Math.max(income - basicDeduction, 0);
  const bracket = findBracket(taxBase, params);
  const incomeTax = fullyExempt
    ? 0
    : Math.max(taxBase * bracket.rate - bracket.deduction, 0);
  const localTax = incomeTax * params.localIncomeTaxRate;
  const totalTax = incomeTax + localTax;
  const netCash = transferPrice - totalTax - transferExpenses - extraCashOut;

  return {
    scenario,
    exemption,
    preDispositionGain,
    postDispositionGain,
    totalGain,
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
    incomeTax,
    localTax,
    totalTax,
    netCash,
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
  const needsDisposition = input.scenario !== 'house';

  if (!parseDate(input.acquisitionDate)) errors.push('종전주택 취득일을 입력해 주세요.');
  if (!parseDate(input.transferDate)) errors.push('양도일을 입력해 주세요.');
  if (!(input.acquisitionPrice > 0)) errors.push('취득가액을 입력해 주세요.');
  if (!(input.transferPrice > 0)) errors.push('양도가액을 입력해 주세요.');
  if (needsDisposition) {
    if (!parseDate(input.dispositionDate || '')) {
      errors.push('관리처분계획인가일을 입력해 주세요.');
    }
    if (!((input.assessedValue || 0) > 0)) {
      errors.push('종전자산 평가액(권리가액)을 입력해 주세요.');
    }
  }

  if (errors.length === 0) {
    if (input.transferDate < input.acquisitionDate) {
      errors.push('양도일이 취득일보다 빠릅니다. 날짜를 확인해 주세요.');
    }
    if (needsDisposition) {
      const disposition = input.dispositionDate || '';
      if (disposition < input.acquisitionDate) {
        errors.push(
          '관리처분계획인가일이 취득일보다 빠릅니다. 이 계산기는 원조합원(인가 전 취득)만 계산합니다.',
        );
      }
      if (input.transferDate < disposition) {
        errors.push(
          '양도일이 관리처분계획인가일보다 빠릅니다. 인가 전 양도라면 "주택으로 양도"를 선택해 주세요.',
        );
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
