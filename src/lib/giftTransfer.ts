/**
 * 증여세·양도세·취득세 계산 엔진 (증여 / 부담부증여 / 가족 간 매매)
 *
 * 원본: 엑셀 「증여세·취득세 계산기 (가족 간 거래 비교)」의 '계산' 시트.
 * 주석의 행 번호는 그 시트의 행입니다. 증여세 계산기와 취득세 계산기가 함께 씁니다.
 * 양도세의 다주택 중과 가산세율과 지방 미분양 감면(2026.12.31. 종료)은 넣지 않았습니다.
 *
 * 수정 후에는 `npm run test:calc` 로 엑셀 결과와 일치하는지 확인하세요.
 */
import { CGT_PARAMS, CgtParams } from '../data/capitalGainsTaxParams';
import { GIFT_TAX_PARAMS, GiftTaxParams } from '../data/giftTaxParams';
import { addMonths, endOfMonth } from './inheritedHouseCgt';
import { PriorGiftInput, PriorGiftStatus, priorGiftStatus, priorGiftValue } from './priorGifts';
import { fullYearsBetween } from './reconstructionCgt';

export type DeductionClass = '배우자' | '직계존속' | '직계비속' | '기타친족' | '없음';

export interface RelationInfo {
  relation: string;
  /** 동일인 그룹 (부모는 한 사람, 조부모도 한 사람으로 합산) */
  group: string;
  deductionClass: DeductionClass;
}

/** 주는 사람과의 관계 (받는 사람 기준) */
export const RELATIONS: RelationInfo[] = [
  { relation: '아버지', group: '부모', deductionClass: '직계존속' },
  { relation: '어머니', group: '부모', deductionClass: '직계존속' },
  { relation: '친할아버지', group: '친조부모', deductionClass: '직계존속' },
  { relation: '친할머니', group: '친조부모', deductionClass: '직계존속' },
  { relation: '외할아버지', group: '외조부모', deductionClass: '직계존속' },
  { relation: '외할머니', group: '외조부모', deductionClass: '직계존속' },
  { relation: '배우자', group: '배우자', deductionClass: '배우자' },
  { relation: '자녀', group: '자녀', deductionClass: '직계비속' },
  { relation: '형제자매', group: '형제자매', deductionClass: '기타친족' },
  { relation: '배우자의 부모', group: '배우자의 부모', deductionClass: '기타친족' },
  { relation: '그 밖의 친족', group: '그 밖의 친족', deductionClass: '기타친족' },
  { relation: '타인', group: '타인', deductionClass: '없음' },
];

export const relationInfo = (relation: string): RelationInfo =>
  RELATIONS.find((item) => item.relation === relation) || RELATIONS[RELATIONS.length - 1];

export type AssetKind = 'house' | 'otherRealEstate' | 'farmland' | 'cash';
export type Method = 'gift' | 'burdened' | 'sale';

export interface TransferInput {
  /** 기준일 (증여일 또는 잔금일) */
  baseDate: string;
  relation: string;
  /** 받는 사람이 미성년자 */
  minor: boolean;
  /** 받는 사람이 증여자의 손자녀 등 (세대생략) */
  grandchild: boolean;
  asset: AssetKind;
  /** 시가 */
  marketPrice: number;
  /** 시가표준액(공시가격) */
  standardPrice: number;
  /** 부담부증여: 받는 사람이 인수하는 채무 */
  debt: number;
  /** 가족 간 매매: 실제 매매대금 */
  salePrice: number;
  /** 채무 인수·대금 지급 능력을 증빙할 수 있음 */
  proof: boolean;
  /** 받는 사람이 거주자 */
  resident: boolean;

  // 증여세 공제
  priorGifts: PriorGiftInput[];
  /** 같은 공제 구분의 다른 증여자에게서 받을 때 이미 쓴 증여재산공제 */
  usedDeduction: number;
  /** 혼인·출산 증여재산공제로 이번에 공제할 금액 */
  marriageDeduction: number;
  /** 합산되는 사전증여분의 증여세 과세표준, 산출세액 */
  priorTaxBase: number;
  priorTax: number;
  filed: boolean;

  // 주는 사람의 양도세 정보
  giverAcquisitionDate: string;
  giverAcquisitionPrice: number;
  giverExpenses: number;
  giverExempt: boolean;
  giverResidenceYears: number;

  // 취득세 세율 판단
  adjustedArea: boolean;
  /** 전용면적 85㎡ 이하 */
  small: boolean;
  /** 취득 후 세대의 주택 수 (이 주택 포함) */
  houseCount: number;
  temporaryTwoHouses: boolean;
  previousHouseAdjusted: boolean;
  /** 중과 제외 주택 */
  heavyExcluded: boolean;
  /** 주는 사람이 1세대 1주택자 */
  giverOneHouse: boolean;

  // 취득세 감면 (매매)
  firstHomeNeverOwned: boolean;
  firstHomeLiving: boolean;
  firstHomeSmall: boolean;
  birthDate: string;
  birthOneHouse: boolean;
  depopulationArea: boolean;
  depopulationEligible: boolean;
  depopulationOutsideCapital: boolean;
  /** 조례 추가 경감률 (0~0.25) */
  ordinanceRate: number;

  /** 상속으로 취득할 때: 상속인이 무주택 가구 */
  heirNoHouse: boolean;
}

export interface PriorGiftRow {
  index: number;
  gift: PriorGiftInput;
  value: number;
  status: PriorGiftStatus;
  group: string;
  /** 이번 증여자와 동일인이어서 실제로 가산되는지 */
  sameGiver: boolean;
}

export type ReliefKey = 'firstHome' | 'birth' | 'depopulation';

export interface ReliefResult {
  key: ReliefKey;
  amount: number;
  /** 요건을 못 갖춘 이유 (비어 있으면 요건 충족) */
  reasons: string[];
  applied: boolean;
}

export type DeductionKind = '-' | '미적용(3년 미만)' | '표2' | '표1';

export interface MethodResult {
  method: Method;
  /** 유상 부분 (인수 채무·매매대금) */
  paidPart: number;
  /** 무상 부분 (증여재산가액) */
  giftPart: number;

  // 증여세
  priorAdded: number;
  giftTaxable: number;
  deductionLimit: number;
  giftDeduction: number;
  marriageDeduction: number;
  giftTaxBase: number;
  giftTaxBeforeCredit: number;
  generationSurcharge: number;
  priorTaxCredit: number;
  filingCredit: number;
  giftTax: number;

  // 양도세 (주는 사람)
  transferPrice: number;
  transferAcquisition: number;
  transferExpenses: number;
  transferGain: number;
  transferTaxableGain: number;
  holdingYears: number;
  deductionKind: DeductionKind;
  longTermRate: number;
  longTermDeduction: number;
  transferTaxBase: number;
  transferIncomeTax: number;
  transferTax: number;

  // 취득세
  paidBase: number;
  giftBase: number;
  paidRate: number;
  giftRate: number;
  acquisitionTax: number;
  surtax: number;
  reliefs: ReliefResult[];
  reliefAmount: number;
  reliefApplied: ReliefKey | null;
  firstHomeHeavyAdjust: number;
  acquisitionTotal: number;

  total: number;
}

export type TransferNote =
  | 'nonResident'
  | 'burdenedProof'
  | 'saleLowPriceGift'
  | 'saleUnfair'
  | 'noProof'
  | 'saleTreatedAsGift'
  | 'reliefOverlap'
  | 'notRealEstate';

/** 엑셀 계산 6행의 문구 (검증용) */
export const TRANSFER_NOTE_EXCEL: Record<TransferNote, string> = {
  nonResident: '상담: 받는 사람이 비거주자. ',
  burdenedProof: '부담부증여: 배우자·직계존비속 간에는 채무 인수를 객관적으로 증명해야 함(§47③). ',
  saleLowPriceGift: '매매: 저가 양수로 증여세 발생. ',
  saleUnfair: '매매: 양도세는 시가로 계산(부당행위계산). ',
  noProof: '취득세: 대가 지급 증빙이 없어 전부 증여로 계산. ',
  saleTreatedAsGift: '매매: 대금이 시가보다 MIN(30%, 3억원) 이상 낮아 취득세는 전부 증여로 계산. ',
  reliefOverlap: '감면 중복: 가장 큰 것 하나만 적용. ',
  notRealEstate: '부동산이 아니므로 양도세·취득세는 계산하지 않음. ',
};

export interface TransferResult {
  deductionClass: DeductionClass;
  giverGroup: string;
  /** 배우자·직계존비속 간 거래 */
  closeFamily: boolean;
  priorRows: PriorGiftRow[];
  /** 동일인에게서 10년 이내 받은 증여재산가액 합계 */
  priorSameGiverTotal: number;
  /** 과세가액에 가산할 금액 (합계 1천만 원 이상일 때) */
  priorAdded: number;
  /** 다른 사람에게서 받아 합산되지 않는 금액 */
  priorOtherGiverTotal: number;
  gift: MethodResult;
  burdened: MethodResult;
  sale: MethodResult;
  /** 세금 합계가 가장 적은 방식 */
  best: Method;
  notes: TransferNote[];
  /** 일시적 2주택 종전 주택 처분기한 */
  temporaryDeadline: string | null;
  /** 상속으로 취득할 때 취득세 합계 */
  inheritAcquisitionTax: number;
  /** 증여세 신고·납부기한 */
  giftFilingDeadline: string;
}

function progressive(taxBase: number, brackets: { over: number; rate: number }[]): number {
  let tax = 0;
  let prevRate = 0;
  for (const bracket of brackets) {
    if (taxBase > bracket.over) tax += (taxBase - bracket.over) * (bracket.rate - prevRate);
    prevRate = bracket.rate;
  }
  return tax;
}

/** 엑셀 ROUND(x, 4) */
const round4 = (value: number) => Math.round((value + Number.EPSILON) * 10000) / 10000;

/** 주택 매매 기본세율 (1~3%) */
export function houseBaseRate(price: number, params: GiftTaxParams = GIFT_TAX_PARAMS): number {
  const a = params.acquisition;
  if (price <= a.houseLowCap) return 0.01;
  if (price <= a.houseHighFloor) return round4(((price * 2) / 300_000_000 - 3) / 100);
  return 0.03;
}

/** 주택 수와 조정대상지역에 따른 중과세율 (해당 없으면 0) */
export function houseHeavyRate(input: TransferInput, params: GiftTaxParams = GIFT_TAX_PARAMS): number {
  const a = params.acquisition;
  if ((input.temporaryTwoHouses && input.houseCount === 2) || input.heavyExcluded) return 0;
  if (input.adjustedArea) {
    if (input.houseCount >= 3) return a.heavyRate12;
    return input.houseCount === 2 ? a.heavyRate8 : 0;
  }
  if (input.houseCount >= 4) return a.heavyRate12;
  return input.houseCount === 3 ? a.heavyRate8 : 0;
}

export function calculateTransfer(
  input: TransferInput,
  params: GiftTaxParams = GIFT_TAX_PARAMS,
  cgt: CgtParams = CGT_PARAMS,
): TransferResult {
  const a = params.acquisition;
  const r = params.relief;
  const info = relationInfo(input.relation);
  const deductionClass = info.deductionClass;
  const closeFamily =
    input.relation === '배우자' || deductionClass === '직계존속' || deductionClass === '직계비속';
  const related = input.relation !== '타인';
  const isHouse = input.asset === 'house';
  const realEstate = input.asset !== 'cash';
  const market = input.marketPrice || 0;
  const salePrice = input.salePrice || 0;
  const diff = market - salePrice;
  const lowPriceThreshold = Math.min(
    market * params.priorGift.lowPriceRatio,
    params.priorGift.lowPriceAmount,
  );
  const lowPrice = diff >= lowPriceThreshold;
  const unfair =
    related && diff >= Math.min(market * params.familySale.unfairRatio, params.familySale.unfairAmount);

  // ── 사전증여 (사전증여 판단 시트)
  const priorRows: PriorGiftRow[] = input.priorGifts.map((gift, index) => {
    const value = priorGiftValue(gift, params);
    const group = relationInfo(gift.party).group;
    return {
      index,
      gift,
      value,
      status: priorGiftStatus(gift, value, input.baseDate, 10),
      group,
      sameGiver: group === info.group,
    };
  });
  const included = priorRows.filter((row) => row.status === 'Y');
  const priorSameGiverTotal = included
    .filter((row) => row.sameGiver)
    .reduce((acc, row) => acc + row.value, 0);
  const priorAdded =
    priorSameGiverTotal >= params.priorGift.aggregationMinimum ? priorSameGiverTotal : 0;
  const priorOtherGiverTotal =
    included.reduce((acc, row) => acc + row.value, 0) - priorSameGiverTotal;

  const d = params.giftDeduction;
  const deductionLimit =
    deductionClass === '배우자'
      ? d.spouse
      : deductionClass === '직계존속'
        ? input.minor
          ? d.ascendantToMinor
          : d.ascendant
        : deductionClass === '직계비속'
          ? d.descendant
          : deductionClass === '기타친족'
            ? d.otherRelative
            : 0;

  const holdingYears =
    input.giverAcquisitionDate && input.baseDate
      ? fullYearsBetween(input.giverAcquisitionDate, input.baseDate)
      : 0;
  const year = Number((input.baseDate || '').slice(0, 4)) || 0;
  let rule = cgt.longTermDeductionByYear[0];
  for (const item of cgt.longTermDeductionByYear) if (item.fromYear <= year) rule = item;
  const firstRule = cgt.longTermDeductionByYear[0];
  const residence = input.giverResidenceYears || 0;
  const minResidence = cgt.longTermDeductionRequirements.minResidenceYears;
  const heavy = houseHeavyRate(input, params);

  const build = (method: Method): MethodResult => {
    // ── B. 거래 구조 (10~11행)
    const paidPart =
      method === 'gift' ? 0 : method === 'burdened' ? Math.min(input.debt || 0, market) : salePrice;
    const giftPart =
      method === 'gift'
        ? market
        : method === 'burdened'
          ? market - paidPart
          : related && lowPrice
            ? diff - lowPriceThreshold
            : 0;

    // ── C. 증여세 (13~23행)
    const giftTaxable = giftPart + (giftPart > 0 ? priorAdded : 0);
    const giftDeduction = Math.min(giftTaxable, Math.max(0, deductionLimit - (input.usedDeduction || 0)));
    const marriageDeduction =
      deductionClass === '직계존속'
        ? Math.min(input.marriageDeduction || 0, d.marriageBirth, giftTaxable - giftDeduction)
        : 0;
    const giftTaxBase = Math.max(0, giftTaxable - giftDeduction - marriageDeduction);
    const giftTaxBeforeCredit = progressive(giftTaxBase, params.brackets);
    const gs = params.generationSkip;
    const generationSurcharge = input.grandchild
      ? giftTaxBeforeCredit * (input.minor && giftPart > gs.minorLargeOver ? gs.minorLargeRate : gs.rate)
      : 0;
    const priorTaxCredit =
      priorAdded === 0 || giftTaxBase === 0
        ? 0
        : Math.min(
            input.priorTax || 0,
            giftTaxBeforeCredit * Math.min(1, (input.priorTaxBase || 0) / giftTaxBase),
          );
    const filingCredit = input.filed
      ? Math.max(0, giftTaxBeforeCredit + generationSurcharge - priorTaxCredit) * params.filingCreditRate
      : 0;
    const giftTax = Math.max(0, giftTaxBeforeCredit + generationSurcharge - priorTaxCredit - filingCredit);

    // ── D. 양도소득세 (25~36행)
    let transferPrice = 0;
    if (realEstate) {
      if (method === 'burdened') transferPrice = paidPart;
      if (method === 'sale') transferPrice = unfair ? market : salePrice;
    }
    let transferAcquisition = 0;
    let transferExpenses = 0;
    if (method === 'burdened' && market !== 0) {
      transferAcquisition = ((input.giverAcquisitionPrice || 0) * transferPrice) / market;
      transferExpenses = ((input.giverExpenses || 0) * transferPrice) / market;
    }
    if (method === 'sale' && transferPrice !== 0) {
      transferAcquisition = input.giverAcquisitionPrice || 0;
      transferExpenses = input.giverExpenses || 0;
    }
    const transferGain = transferPrice - transferAcquisition - transferExpenses;
    let transferTaxableGain = 0;
    if (method !== 'gift') {
      // 고가주택 판정: 부담부증여는 재산 전체 시가, 매매는 양도가액
      const whole = method === 'burdened' ? market : transferPrice;
      transferTaxableGain = Math.max(
        0,
        isHouse && input.giverExempt
          ? whole <= cgt.highPriceThreshold
            ? 0
            : (transferGain * (whole - cgt.highPriceThreshold)) / whole
          : transferGain,
      );
    }
    let deductionKind: DeductionKind = '-';
    if (transferPrice !== 0) {
      if (holdingYears < cgt.longTermDeductionRequirements.minHoldingYears) deductionKind = '미적용(3년 미만)';
      else deductionKind = isHouse && input.giverExempt && residence >= minResidence ? '표2' : '표1';
    }
    let longTermRate = 0;
    if (deductionKind === '표2') {
      const t = rule.table2;
      longTermRate =
        Math.min(t.holdingMaxRate, holdingYears * t.holdingRatePerYear) +
        (residence < minResidence ? 0 : Math.min(t.residenceMaxRate, residence * t.residenceRatePerYear));
    } else if (deductionKind === '표1') {
      if (isHouse) {
        const t = rule.table1;
        longTermRate = Math.max(
          Math.min(t.holdingMaxRate, holdingYears * t.holdingRatePerYear),
          residence < minResidence ? 0 : Math.min(t.residenceMaxRate, residence * t.residenceRatePerYear),
        );
      } else {
        // 주택 외 부동산은 현행 표1 (연 2%, 한도 30%)
        longTermRate = Math.min(
          firstRule.table1.holdingMaxRate,
          holdingYears * firstRule.table1.holdingRatePerYear,
        );
      }
    }
    const beforeCap = transferTaxableGain * longTermRate;
    const longTermDeduction =
      !rule.cap || !isHouse
        ? beforeCap
        : Math.min(beforeCap, rule.cap * (market === 0 ? 0 : Math.min(1, transferPrice / market)));
    const afterDeduction = transferTaxableGain - longTermDeduction;
    const transferTaxBase = Math.max(0, afterDeduction - Math.min(cgt.basicDeduction, afterDeduction));
    const shortRate =
      holdingYears < 1 ? (isHouse ? 0.7 : 0.5) : holdingYears < 2 ? (isHouse ? 0.6 : 0.4) : 0;
    const transferIncomeTax =
      transferPrice === 0
        ? 0
        : Math.max(progressive(transferTaxBase, cgt.brackets), transferTaxBase * shortRate);
    const transferTax = transferIncomeTax * (1 + cgt.localIncomeTaxRate);

    // ── E. 취득세 (38~51행)
    let paidBase = 0;
    if (realEstate && method === 'burdened') paidBase = closeFamily && !input.proof ? 0 : paidPart;
    if (realEstate && method === 'sale') {
      if (closeFamily && (!input.proof || lowPrice)) paidBase = 0;
      else paidBase = unfair ? market : salePrice;
    }
    const giftBase = realEstate
      ? Math.max(0, market - paidBase) * (method === 'sale' && paidBase > 0 ? 0 : 1)
      : 0;
    // 유상 취득세율: 부담부증여는 주택 전체 가액으로 구간 판정
    const rateBasis = method === 'burdened' ? market : paidBase;
    let paidRate = 0;
    if (paidBase !== 0) {
      if (isHouse) paidRate = heavy === 0 ? houseBaseRate(rateBasis, params) : heavy;
      else paidRate = input.asset === 'farmland' ? a.farmlandRate : a.otherRealEstateRate;
    }
    let giftRate = 0;
    if (giftBase !== 0) {
      if (isHouse) {
        giftRate =
          input.adjustedArea &&
          (input.standardPrice || 0) >= a.giftHeavyStandardPrice &&
          !(input.giverOneHouse && closeFamily)
            ? a.heavyRate12
            : a.giftRate;
      } else giftRate = a.giftRate;
    }
    const acquisitionTax = paidBase * paidRate + giftBase * giftRate;
    const ruralRate = (rate: number) => {
      if (rate === 0) return 0;
      if (isHouse && input.small) return 0;
      if (rate === a.heavyRate8) return 0.006;
      return rate >= a.heavyRate12 ? 0.01 : 0.002;
    };
    const paidEducation =
      paidRate === 0
        ? 0
        : paidRate >= a.heavyRate8
          ? 0.004
          : isHouse && paidRate <= 0.03
            ? paidRate * 0.1
            : (paidRate - 0.02) * 0.2;
    const giftEducation = giftRate === 0 ? 0 : giftRate >= a.heavyRate8 ? 0.004 : (giftRate - 0.02) * 0.2;
    const surtax =
      paidBase * (paidEducation + ruralRate(paidRate)) + giftBase * (giftEducation + ruralRate(giftRate));

    // 감면: 유상거래(매매)만
    const reliefs: ReliefResult[] = [];
    if (method === 'sale') {
      const base = houseBaseRate(paidBase, params);
      const notPaid = paidBase <= 0;
      const first: string[] = [];
      if (!isHouse) first.push('주택이 아님');
      if (notPaid) first.push('유상 취득으로 인정되지 않음');
      if (!input.firstHomeNeverOwned) first.push('본인과 배우자가 주택을 소유한 사실이 있음');
      if (!input.firstHomeLiving) first.push('거주 목적과 3년 유지 요건을 충족하지 않음');
      if (input.minor) first.push('미성년자는 대상이 아님');
      if (paidBase > r.priceCap) first.push('취득가액 12억 원 초과');
      if (input.baseDate > r.firstHomeUntil) first.push('감면 기한 경과');
      reliefs.push({
        key: 'firstHome',
        reasons: first,
        amount:
          first.length === 0
            ? Math.min(paidBase * base, input.firstHomeSmall ? r.firstHomeSmallCap : r.firstHomeCap)
            : 0,
        applied: false,
      });

      const birth: string[] = [];
      if (!isHouse) birth.push('주택이 아님');
      if (!input.birthDate) birth.push('자녀 출생일을 입력하지 않음');
      if (!input.birthOneHouse) birth.push('1가구 1주택이고 자녀와 거주하는 요건을 충족하지 않음');
      if (market > r.priceCap) birth.push('취득가액 12억 원 초과');
      if (input.birthDate) {
        if (input.birthDate > r.birthUntil) birth.push('출산 기한 경과');
        if (input.baseDate > addMonths(input.birthDate, 60)) birth.push('출생일부터 5년 경과');
        if (input.baseDate < addMonths(input.birthDate, -12)) birth.push('출생 1년 전보다 이른 취득');
      }
      reliefs.push({
        key: 'birth',
        reasons: birth,
        amount: birth.length === 0 ? Math.min(acquisitionTax, r.birthCap) : 0,
        applied: false,
      });

      const depop: string[] = [];
      if (!isHouse) depop.push('주택이 아님');
      if (notPaid) depop.push('유상 취득으로 인정되지 않음');
      if (!input.depopulationArea) depop.push('대상 지역의 주택이 아님');
      if (!input.depopulationEligible) depop.push('무주택 또는 1가구 1주택 요건을 충족하지 않음');
      if (input.adjustedArea) depop.push('조정대상지역');
      const priceCap = input.depopulationOutsideCapital
        ? r.depopulationPriceCapOutsideCapital
        : r.depopulationPriceCap;
      if (paidBase > priceCap)
        depop.push(`취득가액 ${input.depopulationOutsideCapital ? '12억' : '3억'} 원 초과`);
      if (input.baseDate > r.depopulationUntil) depop.push('감면 기한 경과');
      const ordinance = input.ordinanceRate || 0;
      reliefs.push({
        key: 'depopulation',
        reasons: depop,
        amount:
          depop.length === 0
            ? Math.min(
                acquisitionTax * (r.depopulationRate + ordinance),
                ordinance > 0 ? r.depopulationCapWithOrdinance : r.depopulationCap,
              )
            : 0,
        applied: false,
      });
    }
    const reliefAmount = Math.max(0, ...reliefs.map((item) => item.amount));
    let reliefApplied: ReliefKey | null = null;
    if (reliefAmount > 0) {
      const winner = reliefs.find((item) => item.amount === reliefAmount) as ReliefResult;
      winner.applied = true;
      reliefApplied = winner.key;
    }
    // 생애최초 감면에는 중과세율을 적용하지 않음 (50행)
    const firstHomeHeavyAdjust =
      reliefApplied === 'firstHome' ? paidBase * (paidRate - houseBaseRate(paidBase, params)) : 0;
    const acquisitionTotal = acquisitionTax - reliefAmount - firstHomeHeavyAdjust + surtax;

    return {
      method,
      paidPart,
      giftPart,
      priorAdded,
      giftTaxable,
      deductionLimit,
      giftDeduction,
      marriageDeduction,
      giftTaxBase,
      giftTaxBeforeCredit,
      generationSurcharge,
      priorTaxCredit,
      filingCredit,
      giftTax,
      transferPrice,
      transferAcquisition,
      transferExpenses,
      transferGain,
      transferTaxableGain,
      holdingYears,
      deductionKind,
      longTermRate,
      longTermDeduction,
      transferTaxBase,
      transferIncomeTax,
      transferTax,
      paidBase,
      giftBase,
      paidRate,
      giftRate,
      acquisitionTax,
      surtax,
      reliefs,
      reliefAmount,
      reliefApplied,
      firstHomeHeavyAdjust,
      acquisitionTotal,
      total: giftTax + transferTax + acquisitionTotal,
    };
  };

  const gift = build('gift');
  const burdened = build('burdened');
  const sale = build('sale');

  const notes: TransferNote[] = [];
  if (!input.resident) notes.push('nonResident');
  if (closeFamily && (input.debt || 0) > 0) notes.push('burdenedProof');
  if (sale.giftPart > 0) notes.push('saleLowPriceGift');
  if (unfair) notes.push('saleUnfair');
  if (closeFamily && !input.proof) notes.push('noProof');
  if (closeFamily && input.proof && sale.paidPart > 0 && sale.paidBase === 0) notes.push('saleTreatedAsGift');
  if (sale.reliefs.filter((item) => item.amount > 0).length > 1) notes.push('reliefOverlap');
  if (!realEstate) notes.push('notRealEstate');

  const order: MethodResult[] = [gift, burdened, sale];
  const minTotal = Math.min(...order.map((item) => item.total));
  const best = (order.find((item) => item.total === minTotal) as MethodResult).method;

  let inheritAcquisitionTax = 0;
  if (realEstate) {
    const rate =
      input.asset === 'farmland'
        ? a.inheritFarmlandTotalRate
        : isHouse && input.heirNoHouse
          ? a.inheritOneHouseRate + a.inheritEducationRate
          : a.inheritRate + a.inheritEducationRate + (isHouse && input.small ? 0 : a.inheritRuralRate);
    inheritAcquisitionTax = (input.standardPrice || 0) * rate;
  }

  return {
    deductionClass,
    giverGroup: info.group,
    closeFamily,
    priorRows,
    priorSameGiverTotal,
    priorAdded,
    priorOtherGiverTotal,
    gift,
    burdened,
    sale,
    best,
    notes,
    temporaryDeadline: input.temporaryTwoHouses
      ? addMonths(input.baseDate, input.adjustedArea && input.previousHouseAdjusted ? 24 : 36)
      : null,
    inheritAcquisitionTax,
    giftFilingDeadline: endOfMonth(input.baseDate, 3),
  };
}

/** 화면에서 빈 값으로 시작할 때 쓰는 기본 입력 */
export const EMPTY_TRANSFER_INPUT: TransferInput = {
  baseDate: '',
  relation: '타인',
  minor: false,
  grandchild: false,
  asset: 'house',
  marketPrice: 0,
  standardPrice: 0,
  debt: 0,
  salePrice: 0,
  proof: true,
  resident: true,
  priorGifts: [],
  usedDeduction: 0,
  marriageDeduction: 0,
  priorTaxBase: 0,
  priorTax: 0,
  filed: true,
  giverAcquisitionDate: '',
  giverAcquisitionPrice: 0,
  giverExpenses: 0,
  giverExempt: false,
  giverResidenceYears: 0,
  adjustedArea: false,
  small: true,
  houseCount: 1,
  temporaryTwoHouses: false,
  previousHouseAdjusted: false,
  heavyExcluded: false,
  giverOneHouse: false,
  firstHomeNeverOwned: false,
  firstHomeLiving: false,
  firstHomeSmall: false,
  birthDate: '',
  birthOneHouse: false,
  depopulationArea: false,
  depopulationEligible: false,
  depopulationOutsideCapital: false,
  ordinanceRate: 0,
  heirNoHouse: false,
};
