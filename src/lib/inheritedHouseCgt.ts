/**
 * 상속주택 양도세 계산 엔진
 *
 * 원본: 엑셀 「상속주택 양도세 계산기 (주택 상속)」의 '계산' 시트.
 * 주석의 행 번호(예: 계산 18행)는 그 시트의 행입니다.
 * 다주택 중과 가산세율은 넣지 않습니다(엑셀 입력 39행은 항상 0으로 봄).
 * 단기보유 세율(70%·60%)만 적용합니다.
 *
 * 수정 후에는 `npm run test:calc` 로 엑셀 결과와 일치하는지 확인하세요.
 */
import { CGT_PARAMS, CgtParams } from '../data/capitalGainsTaxParams';
import { INHERITED_PARAMS } from '../data/inheritedHouseParams';
import { fullYearsBetween } from './reconstructionCgt';

export type InheritedForm = 'house' | 'right' | 'onePlusOne';
export type ExemptionChoice = 'auto' | 'Y' | 'N';

export interface InheritedHeirInput {
  name: string;
  /** 상속개시 당시 지분율 (0~1) */
  inheritShare: number;
  /** 이번에 양도하는 상속 지분율 (0~1) */
  transferShare: number;
  /** 상속개시 당시 피상속인과 동일세대 */
  sameHousehold: boolean;
  /** 동거봉양 합가 예외 */
  cohabitException: boolean;
  /** 최대지분 동률일 때 소유자 */
  tieOwner: boolean;
  /** 양도일 현재 세대의 다른 주택 수 */
  otherHouses: number;
  /** 공동상속주택 소수지분을 2개 이상 보유 */
  multiMinority: boolean;
  /** 세대에 다른 특례주택 있음 */
  otherSpecial: boolean;
  /** 상속 후 이 주택 거주 시작일·종료일 (없으면 빈 문자열) */
  residenceStart: string;
  residenceEnd: string;
  /** 상속 전 동일세대로 함께 거주한 연수 */
  priorCohabitYears: number;
  /** 비과세 적용: 자동 / 적용 / 미적용 */
  exemption: ExemptionChoice;
  /** 올해 이미 쓴 양도소득 기본공제 */
  usedBasicDeduction: number;
  /** 개인별 추가 필요경비 */
  extraExpenses: number;
  /** 상속 외 원인으로 추가 취득한 지분 (없으면 0) */
  addShare: number;
  addDate: string;
  addPrice: number;
}

export interface DecedentHouseInput {
  /** 피상속인 취득일 (양도하는 주택은 상속주택의 피상속인 취득일을 씀) */
  acquisitionDate: string;
  residenceYears: number;
  livedAtDeath: boolean;
  standardPrice: number;
}

export interface GeneralHouseInput {
  /** 일반주택을 보유한 세대의 상속인 (0부터) */
  heirIndex: number;
  transferDate: string;
  transferPrice: number;
  acquisitionDate: string;
  acquisitionPrice: number;
  expenses: number;
  /** 피상속인에게서 증여받은 주택 */
  giftFromDecedent: boolean;
  /** 취득 당시 조정대상지역 */
  adjustedArea: boolean;
  /** 상속주택과 이 일반주택을 뺀 그 밖의 주택 수 */
  otherHouses: number;
  shareSelf: number;
  shareSpouse: number;
  residenceStart: string;
  residenceEnd: string;
}

export interface InheritedInput {
  transferDate: string;
  transferPrice: number;
  inheritDate: string;
  decedentAcquisitionDate: string;
  inheritValue: number;
  form: InheritedForm;
  /** 피상속인 취득 당시 조정대상지역 */
  adjustedAtDecedentAcquisition: boolean;
  /** 상속개시일 당시 조정대상지역 */
  adjustedAtInheritance: boolean;
  /** 특수관계인에게 양도 */
  relatedParty: boolean;
  /** 상속 취득 관련 필요경비 (주택 전체) */
  acquisitionExpenses: number;
  /** 양도비 (주택 전체) */
  transferExpenses: number;
  /** 양도하는 주택의 피상속인 거주연수·거주 여부·기준시가 (선순위 판단용) */
  mainHouse: Omit<DecedentHouseInput, 'acquisitionDate'>;
  /** 피상속인이 상속개시 당시 보유한 다른 주택 (최대 2채) */
  otherDecedentHouses: DecedentHouseInput[];
  heirs: InheritedHeirInput[];
  general?: GeneralHouseInput | null;
}

/** 엑셀 계산 시트의 판정 문구 (화면에서는 쉬운 말로 바꿔 보여 줌) */
export type ShareClass =
  | '-'
  | '단독'
  | '소수지분'
  | '최대지분'
  | '최대지분(동률·소유자)'
  | '동률·소유자 아님';
export type Priority = '선순위(1채)' | '선순위' | '후순위';
export type HouseholdStatus = '-' | '동일세대' | '동일세대(동거봉양 예외)' | '별도세대';
export type SpecialStatus =
  | '-'
  | '특례 없음(후순위)'
  | '특례 없음(동일세대)'
  | '상속주택(단독소유로 변경)'
  | '소수지분(주택 수 제외)'
  | '상속주택(소유자)';
export type AutoExemption = '-' | 'Y' | 'N(다른 주택 보유)' | 'N(보유 2년 미만)' | 'N(거주 2년 미만)';
export type Treatment =
  | '-'
  | '주택 수에 포함(특례 없음)'
  | '§155③: 주택 수에서 제외'
  | '§155②: 상속주택 특례 대상';
export type DeductionKind = '-' | '미적용(3년 미만)' | '표2' | '표1';

export type HeirNote =
  | 'formOutOfScope'
  | 'otherSpecial'
  | 'multiMinority'
  | 'twoOrMoreOtherHouses'
  | 'oneOtherHouseAuto'
  | 'tieOwnerNeeded'
  | 'cohabitCheck'
  | 'addShareUnderTwoYears';

/** 엑셀 계산 21행의 문구 (검증용) */
export const HEIR_NOTE_EXCEL: Record<HeirNote, string> = {
  formOutOfScope: '상담: 입주권·분양권·1+1은 이 버전 범위 밖. ',
  otherSpecial: '상담: 다른 특례주택 보유. ',
  multiMinority: '상담: 소수지분 2개 이상(선순위 1개만 제외). ',
  twoOrMoreOtherHouses: '상담: 다른 주택 2채 이상. ',
  oneOtherHouseAuto: '다른 주택 1채: 일시적 2주택 등은 직접 판정. ',
  tieOwnerNeeded: '최대지분 동률: 소유자 1명을 지정. ',
  cohabitCheck: '동거봉양 요건 확인. ',
  addShareUnderTwoYears: '상담: 추가 취득 지분 보유 2년 미만. ',
};

export interface DeductionDetail {
  kind: DeductionKind;
  holdingYears: number;
  residenceYears: number;
  holdingRate: number;
  residenceRate: number;
  rate: number;
  /** 한도 적용 전 공제액 */
  amount: number;
}

export interface HeirResult {
  index: number;
  name: string;
  /** 상속 지분이 있어 계산 대상인지 */
  active: boolean;
  shareClass: ShareClass;
  householdStatus: HouseholdStatus;
  specialStatus: SpecialStatus;
  residenceRequired: boolean;
  /** 비과세 판정용 보유연수 (계산 14행) */
  exemptionHoldingYears: number;
  /** 상속 후 본인 거주연수 (15행) */
  ownResidenceYears: number;
  /** 판정용 거주연수: 선순위 공동상속주택은 최장 거주자 (16행) */
  residenceYears: number;
  /** 비과세용 거주연수: 동일세대 통산 포함 (17행) */
  exemptionResidenceYears: number;
  autoExemption: AutoExemption;
  /** 비과세 적용(최종) */
  exemption: boolean;
  treatment: Treatment;
  notes: HeirNote[];

  // B-1. 상속받은 지분
  transferShare: number;
  transferPrice: number;
  acquisitionPrice: number;
  expenses: number;
  gain: number;
  taxableGain: number;
  inherited: DeductionDetail;

  // B-2. 추가 취득 지분
  addShare: number;
  addTransferPrice: number;
  addAcquisitionPrice: number;
  addGain: number;
  addTaxableGain: number;
  added: DeductionDetail;

  // B-3. 합산과 세액
  totalTaxableGain: number;
  longTermDeduction: number;
  /** 공제 한도(원). 한도가 없으면 null */
  longTermDeductionCap: number | null;
  capApplied: boolean;
  income: number;
  basicDeduction: number;
  expandedBasicDeduction: boolean;
  taxBase: number;
  rateHoldingYears: number;
  basicRateTax: number;
  shortTermTax: number;
  incomeTax: number;
  localIncomeTax: number;
  totalTax: number;
  netCash: number;
}

export type GeneralVerdict =
  | 'exemptMinority'
  | 'consultOtherHouses'
  | 'consultOverlap'
  | 'taxedGift'
  | 'exemptInherited'
  | 'taxedAcquiredAfter'
  | 'taxedCounted'
  | 'taxedOwnRequirement';

export interface ScenarioColumn {
  share: number;
  gain: number;
  taxableGain: number;
  deductionKind: DeductionKind;
  deductionRate: number;
  longTermDeduction: number;
  income: number;
  basicDeduction: number;
  taxBase: number;
  incomeTax: number;
  totalTax: number;
}

export type OrderNote =
  | 'generalNotCounted'
  | 'addShareIgnored'
  | 'shareSumNot100'
  | 'consult';

export interface GeneralResult {
  heirIndex: number;
  heirName: string;
  treatment: Treatment;
  /** 일반주택을 상속개시 당시 보유 (68행) */
  ownedAtInheritance: boolean;
  /** 2013.2.14. 이전 취득 (69행) */
  acquiredBefore2013: boolean;
  /** 상속개시 전 2년 내 피상속인에게서 증여받음 (70행) */
  giftWithinTwoYears: boolean;
  holdingYears: number;
  residenceYears: number;
  /** 일반주택 자체의 비과세 요건 (73행) */
  ownRequirement: 'Y' | 'N(보유 2년 미만)' | 'N(거주 2년 미만)';
  verdict: GeneralVerdict;
  /** 엑셀 74행 문구 (검증용) */
  verdictExcel: string;
  exempt: boolean;
  /** 가정별 세액 (77~99행의 B~G열) */
  columns: {
    selfExempt: ScenarioColumn;
    spouseExempt: ScenarioColumn;
    selfTaxed: ScenarioColumn;
    spouseTaxed: ScenarioColumn;
    inheritedExempt: ScenarioColumn;
    inheritedTaxed: ScenarioColumn;
  };
  /** 지금 일반주택만 양도할 때 세액 (102행) */
  generalNowTax: number;
  /** [가] 일반주택 먼저 */
  orderA: { first: number; second: number; total: number; secondExempt: boolean };
  /** [나] 상속주택 먼저 */
  orderB: { first: number; second: number; total: number; secondExempt: boolean };
  better: 'general' | 'inherited' | 'same';
  difference: number;
  notes: OrderNote[];
}

export interface InheritedResult {
  coInheritance: boolean;
  priority: Priority;
  heirs: HeirResult[];
  totals: {
    transferPrice: number;
    gain: number;
    taxableGain: number;
    longTermDeduction: number;
    incomeTax: number;
    localIncomeTax: number;
    totalTax: number;
    netCash: number;
  };
  /** 예정신고·납부기한 (양도일이 속한 달의 말일부터 2개월) */
  filingDeadline: string;
  general: GeneralResult | null;
}

type DeductionRule = CgtParams['longTermDeductionByYear'][number];

const pad = (n: number) => String(n).padStart(2, '0');

function ruleFor(date: string, params: CgtParams): DeductionRule {
  const year = Number((date || '').slice(0, 4)) || 0;
  let found = params.longTermDeductionByYear[0];
  for (const rule of params.longTermDeductionByYear) {
    if (rule.fromYear <= year) found = rule;
  }
  return found;
}

/** 엑셀 EDATE: 개월 수를 더하고, 말일을 넘으면 그 달의 말일 */
export function addMonths(date: string, months: number): string {
  const [y, m, d] = date.split('-').map(Number);
  const total = y * 12 + (m - 1) + months;
  const ny = Math.floor(total / 12);
  const nm = (total % 12) + 1;
  const last = new Date(Date.UTC(ny, nm, 0)).getUTCDate();
  return `${ny}-${pad(nm)}-${pad(Math.min(d, last))}`;
}

/** 엑셀 EOMONTH */
export function endOfMonth(date: string, months: number): string {
  const [y, m] = date.split('-').map(Number);
  const total = y * 12 + (m - 1) + months;
  const ny = Math.floor(total / 12);
  const nm = (total % 12) + 1;
  const last = new Date(Date.UTC(ny, nm, 0)).getUTCDate();
  return `${ny}-${pad(nm)}-${pad(last)}`;
}

const laterOf = (a: string, b: string) => (a >= b ? a : b);

/** 거주 시작일(기준일보다 이르면 기준일)부터 종료일(없으면 양도일)까지의 만 연수 */
function residenceYearsFrom(start: string, floor: string, end: string, transferDate: string): number {
  if (!start) return 0;
  const from = laterOf(start, floor);
  const to = end || transferDate;
  if (from >= to) return 0;
  return fullYearsBetween(from, to);
}

/** 기본세율 산출세액 (엑셀: 구간별 증가분 합) */
function progressiveTax(taxBase: number, params: CgtParams): number {
  let tax = 0;
  let prevRate = 0;
  for (const bracket of params.brackets) {
    if (taxBase > bracket.over) tax += (taxBase - bracket.over) * (bracket.rate - prevRate);
    prevRate = bracket.rate;
  }
  return tax;
}

function shortTermTax(taxBase: number, holdingYears: number, params: CgtParams): number {
  if (holdingYears < 1) return taxBase * params.shortTermRates.underOneYear;
  if (holdingYears < 2) return taxBase * params.shortTermRates.underTwoYears;
  return 0;
}

function taxableGainOf(gain: number, exempt: boolean, housePrice: number, params: CgtParams): number {
  if (!exempt) return Math.max(0, gain);
  if (housePrice <= params.highPriceThreshold) return 0;
  return Math.max(0, (gain * (housePrice - params.highPriceThreshold)) / housePrice);
}

function deductionRates(
  kind: DeductionKind,
  holdingYears: number,
  residenceYears: number,
  rule: DeductionRule,
  params: CgtParams,
) {
  const table = kind === '표2' ? rule.table2 : kind === '표1' ? rule.table1 : null;
  if (!table) return { holdingRate: 0, residenceRate: 0, rate: 0 };
  const holdingRate = Math.min(table.holdingMaxRate, holdingYears * table.holdingRatePerYear);
  const residenceRate =
    residenceYears < params.longTermDeductionRequirements.minResidenceYears
      ? 0
      : Math.min(table.residenceMaxRate, residenceYears * table.residenceRatePerYear);
  const rate = kind === '표2' ? holdingRate + residenceRate : Math.max(holdingRate, residenceRate);
  return { holdingRate, residenceRate, rate };
}

function deductionKind(
  holdingYears: number,
  oneHouse: boolean,
  residenceYears: number,
  params: CgtParams,
): DeductionKind {
  const req = params.longTermDeductionRequirements;
  if (holdingYears < req.minHoldingYears) return '미적용(3년 미만)';
  return oneHouse && residenceYears >= req.minResidenceYears ? '표2' : '표1';
}

/** 선순위 상속주택 판정 (계산 8행) */
function judgePriority(input: InheritedInput): Priority {
  const others = input.otherDecedentHouses.filter((house) => house.acquisitionDate);
  if (others.length === 0) return '선순위(1채)';
  const main = input.mainHouse;
  const mainDate = input.decedentAcquisitionDate;
  const ahead = others.some((other) => {
    if (other.acquisitionDate < mainDate) return true;
    if (other.acquisitionDate > mainDate) return false;
    if (other.residenceYears > main.residenceYears) return true;
    if (other.residenceYears < main.residenceYears) return false;
    if (other.livedAtDeath && !main.livedAtDeath) return true;
    if (other.livedAtDeath !== main.livedAtDeath) return false;
    return other.standardPrice > main.standardPrice;
  });
  return ahead ? '후순위' : '선순위';
}

const EMPTY_DEDUCTION: DeductionDetail = {
  kind: '-',
  holdingYears: 0,
  residenceYears: 0,
  holdingRate: 0,
  residenceRate: 0,
  rate: 0,
  amount: 0,
};

function emptyHeir(index: number, name: string): HeirResult {
  return {
    index,
    name,
    active: false,
    shareClass: '-',
    householdStatus: '-',
    specialStatus: '-',
    residenceRequired: false,
    exemptionHoldingYears: 0,
    ownResidenceYears: 0,
    residenceYears: 0,
    exemptionResidenceYears: 0,
    autoExemption: '-',
    exemption: false,
    treatment: '-',
    notes: [],
    transferShare: 0,
    transferPrice: 0,
    acquisitionPrice: 0,
    expenses: 0,
    gain: 0,
    taxableGain: 0,
    inherited: EMPTY_DEDUCTION,
    addShare: 0,
    addTransferPrice: 0,
    addAcquisitionPrice: 0,
    addGain: 0,
    addTaxableGain: 0,
    added: EMPTY_DEDUCTION,
    totalTaxableGain: 0,
    longTermDeduction: 0,
    longTermDeductionCap: null,
    capApplied: false,
    income: 0,
    basicDeduction: 0,
    expandedBasicDeduction: false,
    taxBase: 0,
    rateHoldingYears: 0,
    basicRateTax: 0,
    shortTermTax: 0,
    incomeTax: 0,
    localIncomeTax: 0,
    totalTax: 0,
    netCash: 0,
  };
}

export function heirDisplayName(heir: { name: string }, index: number): string {
  return heir.name.trim() || `상속인${index + 1}`;
}

export function calculateInheritedCgt(
  input: InheritedInput,
  params: CgtParams = CGT_PARAMS,
): InheritedResult {
  const expanded = params.expandedBasicDeduction;
  const rule = ruleFor(input.transferDate, params);
  const shares = input.heirs.map((heir) => heir.inheritShare || 0);
  const coInheritance = shares.filter((share) => share > 0).length >= 2;
  const maxShare = Math.max(0, ...shares);
  const maxCount = shares.filter((share) => share === maxShare).length;
  const tieOwnerCount = input.heirs.filter((heir) => heir.tieOwner).length;
  const priority = judgePriority(input);

  // 15행: 상속 후 본인 거주연수 (지분이 없는 상속인은 0)
  const ownResidence = input.heirs.map((heir) =>
    (heir.inheritShare || 0) > 0
      ? residenceYearsFrom(heir.residenceStart, input.inheritDate, heir.residenceEnd, input.transferDate)
      : 0,
  );
  const longestResidence = Math.max(0, ...ownResidence);

  const heirs: HeirResult[] = input.heirs.map((heir, index) => {
    const name = heirDisplayName(heir, index);
    const inheritShare = heir.inheritShare || 0;
    if (inheritShare <= 0) return emptyHeir(index, name);

    // ── A. 사전 판단
    let shareClass: ShareClass;
    if (!coInheritance) shareClass = '단독';
    else if (inheritShare < maxShare) shareClass = '소수지분';
    else if (maxCount === 1) shareClass = '최대지분';
    else shareClass = heir.tieOwner ? '최대지분(동률·소유자)' : '동률·소유자 아님';

    const householdStatus: HouseholdStatus = heir.sameHousehold
      ? heir.cohabitException
        ? '동일세대(동거봉양 예외)'
        : '동일세대'
      : '별도세대';

    const transferShare = heir.transferShare || 0;
    const addShare = heir.addShare || 0;
    const soleNow = transferShare + addShare >= 0.9999;

    let specialStatus: SpecialStatus;
    if (priority === '후순위') specialStatus = '특례 없음(후순위)';
    else if (householdStatus === '동일세대') specialStatus = '특례 없음(동일세대)';
    else if (coInheritance && soleNow) specialStatus = '상속주택(단독소유로 변경)';
    else if (shareClass === '소수지분' || shareClass === '동률·소유자 아님')
      specialStatus = '소수지분(주택 수 제외)';
    else specialStatus = '상속주택(소유자)';

    const residenceRequired = heir.sameHousehold
      ? input.adjustedAtDecedentAcquisition
      : input.adjustedAtInheritance;
    const exemptionStart = heir.sameHousehold ? input.decedentAcquisitionDate : input.inheritDate;
    const exemptionHoldingYears = fullYearsBetween(exemptionStart, input.transferDate);
    const ownResidenceYears = ownResidence[index];
    const residenceYears =
      coInheritance && priority !== '후순위' && householdStatus !== '동일세대' && !soleNow
        ? longestResidence
        : ownResidenceYears;
    const exemptionResidenceYears =
      residenceYears + (heir.sameHousehold ? heir.priorCohabitYears || 0 : 0);

    const otherHouses = heir.otherHouses || 0;
    let autoExemption: AutoExemption;
    if (otherHouses > 0) autoExemption = 'N(다른 주택 보유)';
    else if (exemptionHoldingYears < 2) autoExemption = 'N(보유 2년 미만)';
    else if (residenceRequired && exemptionResidenceYears < 2) autoExemption = 'N(거주 2년 미만)';
    else autoExemption = 'Y';
    const exemption = heir.exemption === 'auto' ? autoExemption === 'Y' : heir.exemption === 'Y';

    const treatment: Treatment = specialStatus.startsWith('특례 없음')
      ? '주택 수에 포함(특례 없음)'
      : specialStatus.startsWith('소수지분')
        ? '§155③: 주택 수에서 제외'
        : '§155②: 상속주택 특례 대상';

    // ── B-1. 상속받은 지분
    const transferPrice = input.transferPrice * transferShare;
    const acquisitionPrice = input.inheritValue * transferShare;
    const expenses =
      (input.acquisitionExpenses + input.transferExpenses) * transferShare + (heir.extraExpenses || 0);
    const gain = transferPrice - acquisitionPrice - expenses;
    const taxableGain = taxableGainOf(gain, exemption, input.transferPrice, params);
    const holdingYears = fullYearsBetween(input.inheritDate, input.transferDate);
    const oneHouse = exemption || otherHouses === 0;
    const kind = deductionKind(holdingYears, oneHouse, residenceYears, params);
    const rates = deductionRates(kind, holdingYears, residenceYears, rule, params);
    const inherited: DeductionDetail = {
      kind,
      holdingYears,
      residenceYears,
      ...rates,
      amount: taxableGain * rates.rate,
    };

    // ── B-2. 추가 취득 지분
    const hasAdd = addShare > 0;
    const addTransferPrice = input.transferPrice * addShare;
    const addAcquisitionPrice = hasAdd ? heir.addPrice || 0 : 0;
    const addGain = hasAdd
      ? addTransferPrice - addAcquisitionPrice - input.transferExpenses * addShare
      : 0;
    const addHoldingYears =
      hasAdd && heir.addDate ? fullYearsBetween(heir.addDate, input.transferDate) : 0;
    const addTaxableGain = taxableGainOf(
      addGain,
      exemption && addHoldingYears >= 2,
      input.transferPrice,
      params,
    );
    const addResidenceYears =
      hasAdd && heir.addDate
        ? residenceYearsFrom(heir.residenceStart, heir.addDate, heir.residenceEnd, input.transferDate)
        : 0;
    let added: DeductionDetail = EMPTY_DEDUCTION;
    if (hasAdd) {
      const addKind = deductionKind(addHoldingYears, oneHouse, addResidenceYears, params);
      const addRates = deductionRates(addKind, addHoldingYears, addResidenceYears, rule, params);
      added = {
        kind: addKind,
        holdingYears: addHoldingYears,
        residenceYears: addResidenceYears,
        ...addRates,
        amount: addTaxableGain * addRates.rate,
      };
    }

    // ── 확인·상담 사유 (21행)
    const notes: HeirNote[] = [];
    if (input.form !== 'house') notes.push('formOutOfScope');
    if (heir.otherSpecial) notes.push('otherSpecial');
    if (heir.multiMinority) notes.push('multiMinority');
    if (otherHouses > 1) notes.push('twoOrMoreOtherHouses');
    if (otherHouses === 1 && heir.exemption === 'auto') notes.push('oneOtherHouseAuto');
    if (shareClass.startsWith('동률') && tieOwnerCount !== 1) notes.push('tieOwnerNeeded');
    if (heir.cohabitException) notes.push('cohabitCheck');
    if (hasAdd && addHoldingYears < 2) notes.push('addShareUnderTwoYears');

    // ── B-3. 합산과 세액
    const totalShare = transferShare + addShare;
    const totalTaxableGain = taxableGain + addTaxableGain;
    const beforeCap = inherited.amount + added.amount;
    const longTermDeductionCap = rule.cap ? rule.cap * totalShare : null;
    const longTermDeduction =
      longTermDeductionCap === null ? beforeCap : Math.min(beforeCap, longTermDeductionCap);
    const income = totalTaxableGain - longTermDeduction;
    const expandedBasicDeduction =
      expanded.enabled &&
      input.transferDate >= expanded.effectiveFrom &&
      oneHouse &&
      residenceYears >= expanded.minResidenceYears &&
      input.transferPrice <= expanded.maxTransferPrice &&
      !input.relatedParty;
    const basicAllowance = expandedBasicDeduction
      ? Math.max(params.basicDeduction, expanded.amount * totalShare)
      : params.basicDeduction;
    const basicDeduction = Math.min(
      income,
      Math.max(0, basicAllowance - (heir.usedBasicDeduction || 0)),
    );
    const taxBase = income - basicDeduction;
    const rateHoldingYears = fullYearsBetween(input.decedentAcquisitionDate, input.transferDate);
    const basicRateTax = progressiveTax(taxBase, params);
    const shortTax = shortTermTax(taxBase, rateHoldingYears, params);
    const incomeTax = Math.max(basicRateTax, shortTax);
    const localIncomeTax = incomeTax * params.localIncomeTaxRate;
    const totalTax = incomeTax + localIncomeTax;
    const netCash = transferPrice + addTransferPrice - input.transferExpenses * totalShare - totalTax;

    return {
      index,
      name,
      active: true,
      shareClass,
      householdStatus,
      specialStatus,
      residenceRequired,
      exemptionHoldingYears,
      ownResidenceYears,
      residenceYears,
      exemptionResidenceYears,
      autoExemption,
      exemption,
      treatment,
      notes,
      transferShare,
      transferPrice,
      acquisitionPrice,
      expenses,
      gain,
      taxableGain,
      inherited,
      addShare,
      addTransferPrice,
      addAcquisitionPrice,
      addGain,
      addTaxableGain,
      added,
      totalTaxableGain,
      longTermDeduction,
      longTermDeductionCap,
      capApplied: longTermDeductionCap !== null && beforeCap > longTermDeductionCap,
      income,
      basicDeduction,
      expandedBasicDeduction: expandedBasicDeduction && basicDeduction > params.basicDeduction,
      taxBase,
      rateHoldingYears,
      basicRateTax,
      shortTermTax: shortTax,
      incomeTax,
      localIncomeTax,
      totalTax,
      netCash,
    };
  });

  const sum = (pick: (heir: HeirResult) => number) => heirs.reduce((acc, heir) => acc + pick(heir), 0);

  return {
    coInheritance,
    priority,
    heirs,
    totals: {
      transferPrice: sum((h) => h.transferPrice + h.addTransferPrice),
      gain: sum((h) => h.gain + h.addGain),
      taxableGain: sum((h) => h.totalTaxableGain),
      longTermDeduction: sum((h) => h.longTermDeduction),
      incomeTax: sum((h) => h.incomeTax),
      localIncomeTax: sum((h) => h.localIncomeTax),
      totalTax: sum((h) => h.totalTax),
      netCash: sum((h) => h.netCash),
    },
    filingDeadline: endOfMonth(input.transferDate, 2),
    general: calculateGeneral(input, heirs, params),
  };
}

interface ColumnArgs {
  housePrice: number;
  date: string;
  share: number;
  acquisitionCost: number;
  expenses: number;
  exempt: boolean;
  holdingYears: number;
  residenceYears: number;
  rateHoldingYears: number;
  relatedParty: boolean;
}

/** D 블록의 한 열 (78~99행) */
function scenarioColumn(args: ColumnArgs, params: CgtParams): ScenarioColumn {
  const { share, housePrice } = args;
  if (share === 0) {
    return {
      share: 0,
      gain: 0,
      taxableGain: 0,
      deductionKind: '-',
      deductionRate: 0,
      longTermDeduction: 0,
      income: 0,
      basicDeduction: 0,
      taxBase: 0,
      incomeTax: 0,
      totalTax: 0,
    };
  }
  const expanded = params.expandedBasicDeduction;
  const rule = ruleFor(args.date, params);
  const gain = housePrice * share - args.acquisitionCost - args.expenses;
  const taxableGain = taxableGainOf(gain, args.exempt, housePrice, params);
  const kind = deductionKind(args.holdingYears, args.exempt, args.residenceYears, params);
  const rates = deductionRates(kind, args.holdingYears, args.residenceYears, rule, params);
  const beforeCap = taxableGain * rates.rate;
  const longTermDeduction = rule.cap ? Math.min(beforeCap, rule.cap * share) : beforeCap;
  const income = taxableGain - longTermDeduction;
  const expandedOk =
    expanded.enabled &&
    args.date >= expanded.effectiveFrom &&
    args.exempt &&
    args.residenceYears >= expanded.minResidenceYears &&
    housePrice <= expanded.maxTransferPrice &&
    !args.relatedParty;
  const basicDeduction = Math.min(
    income,
    expandedOk ? Math.max(params.basicDeduction, expanded.amount * share) : params.basicDeduction,
  );
  const taxBase = income - basicDeduction;
  const incomeTax = Math.max(
    progressiveTax(taxBase, params),
    shortTermTax(taxBase, args.rateHoldingYears, params),
  );
  return {
    share,
    gain,
    taxableGain,
    deductionKind: kind,
    deductionRate: rates.rate,
    longTermDeduction,
    income,
    basicDeduction,
    taxBase,
    incomeTax,
    totalTax: incomeTax * (1 + params.localIncomeTaxRate),
  };
}

/** D. 일반주택을 양도할 때 (계산 65~110행) */
function calculateGeneral(
  input: InheritedInput,
  heirs: HeirResult[],
  params: CgtParams,
): GeneralResult | null {
  const g = input.general;
  if (!g) return null;
  const heirInput = input.heirs[g.heirIndex];
  const heir = heirs[g.heirIndex];
  if (!heirInput || !heir) return null;

  const treatment = heir.treatment;
  const ownedAtInheritance = g.acquisitionDate <= input.inheritDate;
  const acquiredBefore2013 = g.acquisitionDate < INHERITED_PARAMS.generalHouseRuleFrom;
  const giftWithinTwoYears =
    g.giftFromDecedent &&
    g.acquisitionDate >= addMonths(input.inheritDate, -24) &&
    g.acquisitionDate <= input.inheritDate;
  const holdingYears = fullYearsBetween(g.acquisitionDate, g.transferDate);
  const residenceYears = residenceYearsFrom(
    g.residenceStart,
    g.acquisitionDate,
    g.residenceEnd,
    g.transferDate,
  );
  const ownRequirement: GeneralResult['ownRequirement'] =
    holdingYears < 2
      ? 'N(보유 2년 미만)'
      : g.adjustedArea && residenceYears < 2
        ? 'N(거주 2년 미만)'
        : 'Y';
  const otherHouses = g.otherHouses || 0;

  let verdict: GeneralVerdict;
  let verdictExcel: string;
  if (ownRequirement !== 'Y') {
    verdict = 'taxedOwnRequirement';
    verdictExcel = `과세(일반주택 요건 미충족: ${ownRequirement})`;
  } else if (treatment.startsWith('§155③')) {
    if (otherHouses === 0) {
      verdict = 'exemptMinority';
      verdictExcel = '비과세(1세대 1주택. 소수지분은 주택 수에서 제외)';
    } else {
      verdict = 'consultOtherHouses';
      verdictExcel = '상담: 나머지 주택끼리 일시적 2주택 등 일반 규정으로 판정';
    }
  } else if (treatment.startsWith('§155②')) {
    if (otherHouses > 0) {
      verdict = 'consultOverlap';
      verdictExcel = '상담: 상속주택 특례와 다른 특례의 중복 적용';
    } else if (giftWithinTwoYears) {
      verdict = 'taxedGift';
      verdictExcel = '과세(상속개시 전 2년 내 피상속인에게서 증여받은 주택)';
    } else if (ownedAtInheritance || acquiredBefore2013) {
      verdict = 'exemptInherited';
      verdictExcel = '비과세(§155② 상속주택 특례)';
    } else {
      verdict = 'taxedAcquiredAfter';
      verdictExcel = '과세(일반주택을 상속개시 후 취득)';
    }
  } else {
    verdict = 'taxedCounted';
    verdictExcel = '과세(상속주택이 주택 수에 포함. 일시적 2주택 등은 직접 판정)';
  }
  const exempt = verdict === 'exemptMinority' || verdict === 'exemptInherited';

  const generalColumn = (share: number, assumeExempt: boolean) =>
    scenarioColumn(
      {
        housePrice: g.transferPrice,
        date: g.transferDate,
        share,
        acquisitionCost: (g.acquisitionPrice || 0) * share,
        expenses: (g.expenses || 0) * share,
        exempt: assumeExempt,
        holdingYears,
        residenceYears,
        rateHoldingYears: holdingYears,
        relatedParty: false,
      },
      params,
    );
  const inheritedShare = heirInput.transferShare || 0;
  const inheritedColumn = (assumeExempt: boolean) =>
    scenarioColumn(
      {
        housePrice: input.transferPrice,
        date: input.transferDate,
        share: inheritedShare,
        acquisitionCost: input.inheritValue * inheritedShare,
        expenses:
          (input.acquisitionExpenses + input.transferExpenses) * inheritedShare +
          (heirInput.extraExpenses || 0),
        exempt: assumeExempt,
        holdingYears: fullYearsBetween(input.inheritDate, input.transferDate),
        residenceYears: heir.residenceYears,
        rateHoldingYears: fullYearsBetween(input.decedentAcquisitionDate, input.transferDate),
        relatedParty: input.relatedParty,
      },
      params,
    );

  const columns = {
    selfExempt: generalColumn(g.shareSelf || 0, true),
    spouseExempt: generalColumn(g.shareSpouse || 0, true),
    selfTaxed: generalColumn(g.shareSelf || 0, false),
    spouseTaxed: generalColumn(g.shareSpouse || 0, false),
    inheritedExempt: inheritedColumn(true),
    inheritedTaxed: inheritedColumn(false),
  };
  const generalExemptTax = columns.selfExempt.totalTax + columns.spouseExempt.totalTax;
  const generalTaxedTax = columns.selfTaxed.totalTax + columns.spouseTaxed.totalTax;

  const generalNowTax = exempt ? generalExemptTax : generalTaxedTax;
  // [가] 일반주택을 판 뒤 상속주택: 1주택. 상속주택의 보유·거주요건을 충족하면 비과세
  const inheritedExemptAfter =
    heir.exemptionHoldingYears >= 2 &&
    !(heir.residenceRequired && heir.exemptionResidenceYears < 2) &&
    otherHouses === 0;
  const orderASecond = inheritedExemptAfter
    ? columns.inheritedExempt.totalTax
    : columns.inheritedTaxed.totalTax;
  // [나] 상속주택을 먼저 팔면 과세, 그 뒤 일반주택은 자체 요건을 충족하면 비과세
  const generalExemptAfter = ownRequirement === 'Y' && otherHouses === 0;
  const orderBSecond = generalExemptAfter ? generalExemptTax : generalTaxedTax;
  const orderA = {
    first: generalNowTax,
    second: orderASecond,
    total: generalNowTax + orderASecond,
    secondExempt: inheritedExemptAfter,
  };
  const orderB = {
    first: columns.inheritedTaxed.totalTax,
    second: orderBSecond,
    total: columns.inheritedTaxed.totalTax + orderBSecond,
    secondExempt: generalExemptAfter,
  };

  const notes: OrderNote[] = [];
  if ((heirInput.otherHouses || 0) === 0) notes.push('generalNotCounted');
  if ((heirInput.addShare || 0) > 0) notes.push('addShareIgnored');
  if (Math.abs((g.shareSelf || 0) + (g.shareSpouse || 0) - 1) > 0.0001) notes.push('shareSumNot100');
  if (verdict === 'consultOtherHouses' || verdict === 'consultOverlap') notes.push('consult');

  return {
    heirIndex: g.heirIndex,
    heirName: heir.name,
    treatment,
    ownedAtInheritance,
    acquiredBefore2013,
    giftWithinTwoYears,
    holdingYears,
    residenceYears,
    ownRequirement,
    verdict,
    verdictExcel,
    exempt,
    columns,
    generalNowTax,
    orderA,
    orderB,
    better: orderA.total < orderB.total ? 'general' : orderA.total > orderB.total ? 'inherited' : 'same',
    difference: Math.abs(orderA.total - orderB.total),
    notes,
  };
}

const isDate = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value || '');

/** 입력값 점검. 문제가 없으면 빈 배열 */
export function validateInheritedInput(input: InheritedInput): string[] {
  const errors: string[] = [];
  if (!isDate(input.transferDate)) errors.push('양도일을 입력해 주세요.');
  if (!(input.transferPrice > 0)) errors.push('양도가액을 입력해 주세요.');
  if (!isDate(input.inheritDate)) errors.push('상속개시일을 입력해 주세요.');
  if (!isDate(input.decedentAcquisitionDate)) errors.push('피상속인이 이 주택을 취득한 날을 입력해 주세요.');
  if (!(input.inheritValue > 0)) errors.push('상속 당시 평가액을 입력해 주세요.');
  if (errors.length > 0) return errors;

  if (input.decedentAcquisitionDate > input.inheritDate)
    errors.push('피상속인 취득일은 상속개시일보다 늦을 수 없습니다.');
  if (input.inheritDate >= input.transferDate) errors.push('양도일은 상속개시일보다 뒤여야 합니다.');

  const shareSum = input.heirs.reduce((acc, heir) => acc + (heir.inheritShare || 0), 0);
  if (shareSum <= 0) errors.push('상속인의 상속 지분율을 입력해 주세요.');
  else if (Math.abs(shareSum - 1) > 0.0001)
    errors.push('상속인들의 상속 지분율 합계가 100%가 되도록 입력해 주세요.');

  input.heirs.forEach((heir, index) => {
    const name = heirDisplayName(heir, index);
    if ((heir.inheritShare || 0) <= 0) return;
    if ((heir.transferShare || 0) > heir.inheritShare + 0.0001)
      errors.push(`${name}: 양도하는 지분율이 상속 지분율보다 클 수 없습니다.`);
    if ((heir.transferShare || 0) + (heir.addShare || 0) > 1.0001)
      errors.push(`${name}: 양도하는 지분율 합계가 100%를 넘습니다.`);
    if (heir.residenceStart && heir.residenceEnd && heir.residenceEnd < heir.residenceStart)
      errors.push(`${name}: 거주 종료일이 시작일보다 빠릅니다.`);
    if ((heir.addShare || 0) > 0) {
      if (!isDate(heir.addDate)) errors.push(`${name}: 추가 취득일을 입력해 주세요.`);
      else if (heir.addDate > input.transferDate)
        errors.push(`${name}: 추가 취득일이 양도일보다 늦습니다.`);
    }
  });
  const transferSum = input.heirs.reduce(
    (acc, heir) => acc + ((heir.inheritShare || 0) > 0 ? (heir.transferShare || 0) + (heir.addShare || 0) : 0),
    0,
  );
  if (transferSum > 1.0001) errors.push('양도하는 지분율의 합계가 100%를 넘습니다.');

  const g = input.general;
  if (g) {
    if (!isDate(g.transferDate)) errors.push('일반주택 양도일을 입력해 주세요.');
    if (!(g.transferPrice > 0)) errors.push('일반주택 양도가액을 입력해 주세요.');
    if (!isDate(g.acquisitionDate)) errors.push('일반주택 취득일을 입력해 주세요.');
    if (isDate(g.transferDate) && isDate(g.acquisitionDate) && g.acquisitionDate >= g.transferDate)
      errors.push('일반주택 양도일은 취득일보다 뒤여야 합니다.');
    if (Math.abs((g.shareSelf || 0) + (g.shareSpouse || 0) - 1) > 0.0001)
      errors.push('일반주택 지분율(본인과 배우자)의 합계가 100%가 되도록 입력해 주세요.');
    if (!input.heirs[g.heirIndex] || (input.heirs[g.heirIndex].inheritShare || 0) <= 0)
      errors.push('일반주택을 보유한 세대의 상속인을 선택해 주세요.');
  }
  return errors;
}
