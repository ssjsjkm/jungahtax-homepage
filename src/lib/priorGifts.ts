/**
 * 사전증여 판단 (상속세·증여세 계산기 공용)
 *
 * 원본: 두 엑셀의 '사전증여 판단' 시트. 유형 순서와 계산식이 같습니다.
 */
import { GIFT_TAX_PARAMS, GiftTaxParams } from '../data/giftTaxParams';
import { fullYearsBetween } from './reconstructionCgt';

export type PriorGiftType =
  | 'cash'
  | 'depositPaid'
  | 'expensePaid'
  | 'loan'
  | 'freeUse'
  | 'corporationLoan'
  | 'lowPrice'
  | 'insurance'
  | 'debtRelief'
  | 'living'
  | 'nominee'
  | 'unexplained'
  | 'reported';

export interface PriorGiftTypeInfo {
  type: PriorGiftType;
  /** 엑셀의 유형 이름 */
  label: string;
  /** 스스로 확인할 질문 */
  question: string;
  amount1Label: string;
  amount2Label?: string;
  yearsLabel?: string;
  shareLabel?: string;
  /** 증여재산가액을 어떻게 계산하는지 */
  howCalculated: string;
  /** 기본 처리: 합산 / 비과세 / 합산배제 */
  handling: '합산' | '비과세' | '합산배제';
}

export const PRIOR_GIFT_TYPES: PriorGiftTypeInfo[] = [
  {
    type: 'cash',
    label: '현금·계좌이체로 받은 돈',
    question:
      '현금이나 계좌이체로 돈을 받은 적이 있나요? 용돈·생활비 명목이라도 모아서 예금·주식·부동산에 쓴 돈은 포함합니다.',
    amount1Label: '받은 금액',
    howCalculated: '받은 금액 전액이 증여재산입니다.',
    handling: '합산',
  },
  {
    type: 'depositPaid',
    label: '전세보증금·취득자금 대납',
    question: '전세보증금, 주택 계약금·잔금, 분양대금, 취득세 등을 대신 내준 적이 있나요?',
    amount1Label: '대신 내준 금액',
    howCalculated: '대신 내준 금액 전액이 증여재산입니다.',
    handling: '합산',
  },
  {
    type: 'expensePaid',
    label: '고가 비용 대납(차량·인테리어 등)',
    question: '차량 구입비, 인테리어 비용, 보험료, 카드대금, 대출 원리금을 대신 내준 적이 있나요?',
    amount1Label: '대신 내준 금액',
    howCalculated: '대신 내준 금액 전액이 증여재산입니다.',
    handling: '합산',
  },
  {
    type: 'loan',
    label: '무이자·저리로 빌린 돈',
    question: '돈을 빌린 적이 있나요? 차용증과 이자 지급, 원금 상환 내역이 있나요?',
    amount1Label: '빌린 금액',
    amount2Label: '1년간 실제로 준 이자',
    yearsLabel: '빌린 기간 (기준일 전 10년 이내분)',
    howCalculated:
      '빌린 금액 × 4.6% − 실제 이자가 연 1천만 원 이상일 때만 과세하고 1년마다 새로 계산합니다. 상환 사실이 없으면 원금 전체를 증여로 볼 수 있습니다.',
    handling: '합산',
  },
  {
    type: 'freeUse',
    label: '가족 소유 부동산 무상 사용',
    question:
      '가족 소유의 집·상가에 무상으로 살거나 사용한 적이 있나요? 소유자와 함께 사는 주택은 제외합니다.',
    amount1Label: '부동산 가액',
    yearsLabel: '무상 사용 기간 (기준일 전 10년 이내분)',
    howCalculated:
      '부동산 가액 × 2% × 3.79079(5년 현재가치)가 1억 원 이상일 때만 과세합니다. 부동산 가액으로 약 13.2억 원 이상이며 5년마다 새로 계산합니다.',
    handling: '합산',
  },
  {
    type: 'corporationLoan',
    label: '가족법인에 무상·저리 대여',
    question: '가족이 주주인 법인에 돈을 무상이나 낮은 이자로 빌려준 적이 있나요?',
    amount1Label: '법인에 빌려준 금액',
    amount2Label: '1년간 법인이 준 이자',
    yearsLabel: '빌려준 기간 (기준일 전 10년 이내분)',
    shareLabel: '받는 사람(주주)의 지분율',
    howCalculated:
      '(대여금 × 4.6% − 실제 이자) × 지분율이 주주별 연 1억 원 이상일 때만 과세합니다. 지배주주와 친족 지분이 30% 이상인 법인만 해당하며 법인세 상당액 차감은 반영하지 않습니다.',
    handling: '합산',
  },
  {
    type: 'lowPrice',
    label: '시세보다 싸게 산 재산(저가 양수)',
    question: '가족에게서 부동산·주식 등을 시세보다 싸게 산 적이 있나요?',
    amount1Label: '시가',
    amount2Label: '실제로 준 대가',
    howCalculated:
      '시가 − 대가가 시가의 30%와 3억 원 중 작은 금액 이상일 때만 과세하고, 그 금액을 뺀 나머지가 증여재산입니다.',
    handling: '합산',
  },
  {
    type: 'insurance',
    label: '보험금 수령(보험료를 다른 사람이 냄)',
    question: '보험료는 다른 사람이 내고 보험금(만기·중도·연금)은 본인이 받은 적이 있나요?',
    amount1Label: '받은 보험금 중 다른 사람이 낸 보험료 비율분',
    howCalculated: '입력한 금액 전액이 증여재산입니다.',
    handling: '합산',
  },
  {
    type: 'debtRelief',
    label: '채무 면제·대신 갚아줌',
    question: '빌린 돈을 탕감받았거나, 다른 사람이 빚을 대신 갚아준 적이 있나요?',
    amount1Label: '면제·대신 변제된 금액',
    howCalculated: '면제되거나 대신 갚아준 금액 전액이 증여재산입니다.',
    handling: '합산',
  },
  {
    type: 'living',
    label: '생활비·교육비·축의금·혼수',
    question: '부양가족으로서 받은 생활비·교육비·치료비, 통상적인 축의금·혼수용품인가요?',
    amount1Label: '금액 (참고용)',
    howCalculated:
      '그 용도에 직접 쓴 것은 비과세입니다. 받아서 예금·주식·부동산에 쓴 돈은 "현금·계좌이체로 받은 돈"으로 입력합니다.',
    handling: '비과세',
  },
  {
    type: 'nominee',
    label: '명의신탁(이름만 빌려준 재산)',
    question: '본인 명의로 되어 있지만 실제 주인은 다른 사람인 주식 등이 있나요?',
    amount1Label: '재산가액',
    howCalculated: '증여로 의제되어 따로 과세되지만 다른 증여와 합산하지 않습니다.',
    handling: '합산배제',
  },
  {
    type: 'unexplained',
    label: '자금 출처를 밝히지 못한 재산 취득',
    question: '소득에 비해 큰 재산을 사거나 빚을 갚았는데 자금 출처를 설명하기 어려운가요?',
    amount1Label: '소명하지 못하는 금액',
    howCalculated: '증여로 추정되어 따로 과세되지만 다른 증여와 합산하지 않습니다.',
    handling: '합산배제',
  },
  {
    type: 'reported',
    label: '이미 신고한 증여',
    question: '증여세를 신고했거나 과세된 증여가 있나요?',
    amount1Label: '신고한 증여재산가액',
    howCalculated: '신고한 금액 그대로 합산합니다.',
    handling: '합산',
  },
];

export const priorGiftInfo = (type: PriorGiftType) =>
  PRIOR_GIFT_TYPES.find((item) => item.type === type) as PriorGiftTypeInfo;

export interface PriorGiftInput {
  type: PriorGiftType;
  /** 증여세: 준 사람(관계). 상속세: 받은 사람 구분 */
  party: string;
  memo: string;
  /** 증여일(대출일·사용 개시일) */
  date: string;
  amount1: number;
  amount2: number;
  years: number;
  /** 지분율 (0~1) */
  share: number;
}

/** 엑셀 K열의 합산 여부 문구 */
export type PriorGiftStatus =
  | 'Y'
  | '합산배제'
  | '비과세'
  | '과세 미달'
  | '증여일 입력'
  | '증여일 확인'
  | 'N(기간 경과)';

/** 증여재산가액 (엑셀 J열) */
export function priorGiftValue(gift: PriorGiftInput, params: GiftTaxParams = GIFT_TAX_PARAMS): number {
  const p = params.priorGift;
  const a1 = gift.amount1 || 0;
  const a2 = gift.amount2 || 0;
  const yearUnits = Math.min(Math.max(1, Math.ceil(gift.years || 0)), 10);
  switch (gift.type) {
    case 'loan': {
      const yearly = a1 * p.loanRate - a2;
      return yearly >= p.loanThreshold ? yearly * yearUnits : 0;
    }
    case 'freeUse': {
      const fiveYears = a1 * p.freeUseRate * p.freeUseFactor;
      return fiveYears >= p.freeUseThreshold
        ? fiveYears * Math.min(Math.max(1, Math.ceil((gift.years || 0) / 5)), 2)
        : 0;
    }
    case 'corporationLoan': {
      const yearly = (a1 * p.loanRate - a2) * (gift.share || 0);
      return yearly >= p.corporationThreshold ? yearly * yearUnits : 0;
    }
    case 'lowPrice': {
      const threshold = Math.min(a1 * p.lowPriceRatio, p.lowPriceAmount);
      return a1 - a2 >= threshold ? a1 - a2 - threshold : 0;
    }
    case 'living':
      return 0;
    default:
      return a1;
  }
}

/** 합산 여부 (엑셀 K열). limitYears: 합산 기간(년) */
export function priorGiftStatus(
  gift: PriorGiftInput,
  value: number,
  baseDate: string,
  limitYears: number,
): PriorGiftStatus {
  if (gift.type === 'nominee' || gift.type === 'unexplained') return '합산배제';
  if (gift.type === 'living') return '비과세';
  if (value === 0) return '과세 미달';
  // 기간을 입력받는 유형은 '기준일 전 10년 이내분'만 적으므로 날짜로 다시 거르지 않음
  if (gift.type === 'loan' || gift.type === 'freeUse' || gift.type === 'corporationLoan') return 'Y';
  if (!gift.date) return '증여일 입력';
  if (gift.date > baseDate) return '증여일 확인';
  return fullYearsBetween(gift.date, baseDate) < limitYears ? 'Y' : 'N(기간 경과)';
}

export const PRIOR_GIFT_STATUS_LABEL: Record<PriorGiftStatus, string> = {
  Y: '합산',
  합산배제: '합산하지 않음 (따로 과세)',
  비과세: '비과세',
  '과세 미달': '과세 기준 미달',
  '증여일 입력': '증여일을 입력해 주세요',
  '증여일 확인': '증여일이 기준일보다 늦습니다',
  'N(기간 경과)': '합산 기간 경과',
};
