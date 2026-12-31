/**
 * 상속세 계산 엔진
 *
 * 원본: 엑셀 「상속세 계산기」의 '재산·채무 질문', '사전증여 판단', '계산' 시트.
 * 주석의 행 번호는 '계산' 시트의 행입니다. 피상속인이 거주자인 경우만 계산합니다.
 *
 * 수정 후에는 `npm run test:calc` 로 엑셀 결과와 일치하는지 확인하세요.
 */
import { GIFT_TAX_PARAMS, GiftTaxParams } from '../data/giftTaxParams';
import { endOfMonth } from './inheritedHouseCgt';
import { PriorGiftInput, PriorGiftStatus, priorGiftStatus, priorGiftValue } from './priorGifts';
import { fullYearsBetween } from './reconstructionCgt';

export type AssetKey =
  | 'house'
  | 'otherRealEstate'
  | 'deposits'
  | 'listedStocks'
  | 'unlistedStocks'
  | 'majorShareholderStocks'
  | 'insurance'
  | 'retirement'
  | 'trust'
  | 'cash'
  | 'receivables'
  | 'others'
  | 'unreportedNominee';

/** 금융재산 상속공제: 대상 / 제외(법에서 제외) / 해당 없음 */
export type FinancialClass = 'included' | 'excluded' | 'none';

export interface AssetInfo {
  key: AssetKey;
  label: string;
  hint: string;
  financial: FinancialClass;
}

/** 입력 2번의 재산 종류 (엑셀 입력 20~32행) */
export const ASSETS: AssetInfo[] = [
  {
    key: 'house',
    label: '주택',
    hint: '이 평가액이 나중에 양도세의 취득가액이 됩니다. 평가 방법을 꼭 골라 주세요.',
    financial: 'none',
  },
  {
    key: 'otherRealEstate',
    label: '그 밖의 부동산 (토지·상가 등)',
    hint: '임대 중이면 임대료 환산가액과 비교해 평가하는지 확인합니다.',
    financial: 'none',
  },
  {
    key: 'deposits',
    label: '예금·적금',
    hint: '상속개시일 현재 잔액에 미수이자(원천징수세액 차감)를 더합니다.',
    financial: 'included',
  },
  {
    key: 'listedStocks',
    label: '상장주식·펀드·채권',
    hint: '상장주식은 상속개시일 전후 각 2개월 종가 평균. 국내 증권사 계좌에 있는 해외주식도 여기에 넣습니다.',
    financial: 'included',
  },
  {
    key: 'unlistedStocks',
    label: '비상장주식·출자지분 (최대주주 아님)',
    hint: '비상장주식 평가는 따로 계산한 금액을 넣습니다.',
    financial: 'included',
  },
  {
    key: 'majorShareholderStocks',
    label: '최대주주 등이 보유한 주식',
    hint: '금융재산 상속공제 대상에서 빠집니다.',
    financial: 'excluded',
  },
  {
    key: 'insurance',
    label: '보험금 (피상속인이 보험료를 낸 것)',
    hint: '수익자가 상속인이어도 상속재산에 포함됩니다.',
    financial: 'included',
  },
  {
    key: 'retirement',
    label: '퇴직금·퇴직수당 등 (회사에서 받는 것)',
    hint: '상속재산에 포함됩니다. 유족연금 등 비과세분은 빼고 넣습니다.',
    financial: 'none',
  },
  { key: 'trust', label: '신탁재산 (금전신탁)', hint: '상속재산에 포함됩니다.', financial: 'included' },
  {
    key: 'cash',
    label: '현금·수표',
    hint: '집에 보관한 현금도 상속재산입니다. 금융재산 상속공제 대상은 아닙니다.',
    financial: 'none',
  },
  {
    key: 'receivables',
    label: '임차보증금·빌려준 돈 등 채권',
    hint: '돌려받을 전세보증금도 상속재산입니다. 회수할 수 없는 채권은 뺍니다.',
    financial: 'none',
  },
  { key: 'others', label: '자동차·회원권·그 밖의 재산', hint: '', financial: 'none' },
  {
    key: 'unreportedNominee',
    label: '신고기한까지 신고하지 않은 타인 명의 금융재산',
    hint: '금융재산 상속공제 대상에서 빠집니다.',
    financial: 'excluded',
  },
];

export type QuestionKey =
  | 'valuables'
  | 'vehicle'
  | 'crypto'
  | 'unpaidIncome'
  | 'unpaidRent'
  | 'corporationReceivable'
  | 'memberships'
  | 'overseas'
  | 'nominee'
  | 'corporationDebt'
  | 'unpaidBills'
  | 'personalDebt'
  | 'unpaidTax';

export type QuestionCategory = '상속재산' | '채무' | '공과금';

export interface QuestionInfo {
  key: QuestionKey;
  category: QuestionCategory;
  question: string;
  point: string;
}

/** 안심상속 조회에 잘 나오지 않아 놓치기 쉬운 항목 (엑셀 '재산·채무 질문' 6~18행) */
export const QUESTIONS: QuestionInfo[] = [
  {
    key: 'valuables',
    category: '상속재산',
    question: '순금·골드바, 귀금속, 미술품·골동품, 고가 시계가 있나요?',
    point: '상속개시일 현재 시가로 평가합니다. 금은 그날의 매입 시세를 기준으로 삼는 것이 일반적입니다.',
  },
  {
    key: 'vehicle',
    category: '상속재산',
    question: '차량(자동차·이륜차·캠핑카)이 있나요?',
    point: '시가(중고 시세)가 원칙입니다. 할부·리스 잔액은 아래 채무에 따로 적습니다.',
  },
  {
    key: 'crypto',
    category: '상속재산',
    question: '가상자산(코인)이 있나요? 해외 거래소와 개인 지갑도 확인했나요?',
    point:
      '국세청장이 고시한 거래소의 가상자산은 상속개시일 전후 각 1개월간 일평균가액의 평균으로 평가합니다. 금융재산 상속공제 대상으로 보지 않았습니다.',
  },
  {
    key: 'unpaidIncome',
    category: '상속재산',
    question: '사망일까지 발생했지만 아직 못 받은 급여·상여·배당·이자·세금 환급금이 있나요?',
    point: '받을 권리가 사망일 전에 확정된 금액은 상속재산입니다.',
  },
  {
    key: 'unpaidRent',
    category: '상속재산',
    question: '임대사업을 했다면 못 받은 월세(미수 임대료)가 있나요?',
    point: '사망일까지의 기간분입니다. 미리 받은 임대료 중 사망일 이후 기간분은 채무에 적습니다.',
  },
  {
    key: 'corporationReceivable',
    category: '상속재산',
    question: '법인에 빌려준 돈(가수금)이 있나요?',
    point:
      '법인 장부의 주주·임원 가수금은 피상속인의 대여금 채권입니다. 회수할 수 없다는 사실을 입증하지 못하면 전액 상속재산입니다.',
  },
  {
    key: 'memberships',
    category: '상속재산',
    question: '회원권(골프·콘도), 분양권·입주권, 특허권·저작권, 영업권이 있나요?',
    point: '분양권·입주권은 낸 금액에 프리미엄을 더해 평가합니다.',
  },
  {
    key: 'overseas',
    category: '상속재산',
    question: '해외에 있는 재산(해외 금융회사 예금, 해외 부동산 등)이 있나요?',
    point:
      '거주자는 국내외 모든 재산이 과세 대상입니다. 금융재산 상속공제 대상으로 보지 않았습니다. 국내 증권사 계좌의 해외주식은 위 "상장주식·펀드·채권"에 넣습니다.',
  },
  {
    key: 'nominee',
    category: '상속재산',
    question: '다른 사람 이름으로 해둔 재산(차명예금, 명의신탁 주식, 미등기 부동산)이 있나요?',
    point:
      '실제 소유자가 피상속인이면 상속재산입니다. 신고기한까지 신고하지 않은 타인 명의 금융재산은 금융재산 상속공제에서 빠집니다.',
  },
  {
    key: 'corporationDebt',
    category: '채무',
    question: '법인에서 빌린 돈(가지급금)이 있나요?',
    point: '법인 장부의 가지급금·대여금입니다. 장부와 금융거래 내역으로 증명해야 공제됩니다.',
  },
  {
    key: 'unpaidBills',
    category: '채무',
    question: '사망일 현재 안 낸 병원비·간병비, 카드대금, 관리비가 있나요?',
    point:
      '사망일 현재 피상속인이 부담할 것이 확정된 금액입니다. 상속인이 대신 냈어도 공제됩니다. 생전에 자녀 카드로 낸 병원비는 피상속인의 채무로 인정받기 어렵습니다.',
  },
  {
    key: 'personalDebt',
    category: '채무',
    question: '개인에게 빌린 돈, 할부·리스 잔액, 미리 받은 임대료·선수금이 있나요?',
    point: '차용증, 이자 지급 내역 등 증빙이 필요합니다. 상속인에게 진 채무는 더 엄격하게 봅니다.',
  },
  {
    key: 'unpaidTax',
    category: '공과금',
    question: '사망일까지의 소득세·재산세·부가가치세·건강보험료 등 아직 안 낸 세금·공과금이 있나요?',
    point:
      '사망 후에 고지되더라도 사망일 이전 기간분이면 공제됩니다. 상속인의 잘못으로 붙은 가산세·가산금은 제외합니다.',
  },
];

export const VALUATION_METHODS = [
  '해당 재산의 매매가액',
  '유사매매사례가액',
  '감정가액',
  '수용·경매·공매가액',
  '기준시가',
  '임대료 환산가액',
];

export const HEIR_CLASSES = ['배우자', '상속인(배우자 외)', '상속인이 아닌 사람'] as const;

export interface AmountPair {
  amount: number;
  /** 그중 배우자가 받거나 승계하는 금액 */
  spouse: number;
}

export interface PresumedRow {
  oneYear: number;
  twoYears: number;
  unknown: number;
}

export type PresumedKey = 'cash' | 'realEstate' | 'other' | 'debt';

export interface InheritanceInput {
  deathDate: string;
  resident: boolean;
  spouseAlive: boolean;
  children: number;
  /** 자녀가 없을 때 직계존속 수 */
  ascendants: number;
  /** 미성년자별 19세까지 남은 연수의 합 */
  minorYears: number;
  /** 65세 이상인 상속인·동거가족 수 (배우자 제외) */
  elderlyCount: number;
  /** 장애인공제액 */
  disabledDeduction: number;
  /** 배우자 상속재산을 분할기한까지 분할·등기 */
  spouseDivided: boolean;
  filed: boolean;
  /** 가업·영농상속공제, 공익법인 출연 등 해당 */
  specialCase: boolean;

  assets: Record<AssetKey, AmountPair>;
  houseMethod: string;
  otherRealEstateMethod: string;
  /** 위 금액에 포함된 비과세·과세가액 불산입 재산 */
  exemptAmount: number;
  questions: Record<QuestionKey, AmountPair>;
  presumed: Record<PresumedKey, PresumedRow>;

  publicCharges: AmountPair;
  bankDebt: AmountPair;
  leaseDeposit: AmountPair;
  otherDebt: AmountPair;
  funeral: number;
  columbarium: number;

  /** party: '배우자' | '상속인(배우자 외)' | '상속인이 아닌 사람' */
  priorGifts: PriorGiftInput[];
  /** 배우자 증여분의 증여세 과세표준 */
  spouseGiftTaxBase: number;
  /** 사전증여재산가액에서 증여재산공제를 뺀 금액 합계 */
  priorNetOfDeduction: number;
  /** 사전증여재산의 증여 당시 산출세액 합계 */
  priorGiftTax: number;

  cohabitHouse: boolean;
  cohabitHouseValue: number;
  cohabitHouseDebt: number;
  /** 상속인이 아닌 자가 유증·사인증여로 받는 재산가액 */
  bequestToNonHeir: number;
  /** 상속 포기로 다음 순위 상속인이 받는 재산가액 */
  renounced: number;
  /** 세대를 건너뛴 상속: 손자녀 등이 받는 재산가액 */
  grandchildAmount: number;
  grandchildMinorLarge: boolean;
  /** 단기 재상속 */
  previousDeathDate: string;
  previousTax: number;
  previousReinheritedValue: number;
  previousTotalValue: number;
}

export type InheritanceNote =
  | 'nonResident'
  | 'specialCase'
  | 'houseStandardPrice'
  | 'houseMethodMissing'
  | 'otherStandardPrice'
  | 'spouseNotDivided'
  | 'notFiled'
  | 'presumed'
  | 'deductionOverLimit'
  | 'spouseOverTotal'
  | 'priorExcluded';

/** 엑셀 계산 6행의 문구 (검증용) */
export const INHERITANCE_NOTE_EXCEL: Record<InheritanceNote, string> = {
  nonResident: '상담: 피상속인이 비거주자. ',
  specialCase: '상담: 가업·영농상속공제, 공익법인 출연. ',
  houseStandardPrice: '주택을 기준시가로 평가: 시가(매매사례·감정가액) 확인 필요. ',
  houseMethodMissing: '주택 평가 방법 미선택. ',
  otherStandardPrice: '그 밖의 부동산을 기준시가로 평가: 시가 확인 필요. ',
  spouseNotDivided: '배우자 상속재산 미분할: 배우자공제 5억원만 적용. ',
  notFiled: '무신고: 일괄공제 5억원만, 신고세액공제 없음. ',
  presumed: '추정상속재산 발생: 용도 소명 자료 확인. ',
  deductionOverLimit: '공제 합계가 한도를 초과: 사전증여·유증 확인. ',
  spouseOverTotal: '배우자 상속분이 재산 합계보다 큼: 입력 확인. ',
  priorExcluded: '사전증여 중 합산에서 빠진 금액 있음: 사전증여 판단 시트 확인. ',
};

export interface InheritancePriorRow {
  index: number;
  gift: PriorGiftInput;
  value: number;
  status: PriorGiftStatus;
}

export interface PresumedResult {
  key: PresumedKey;
  /** 기준 금액 이상이어서 판단 대상이 된 처분·인출액 (미달이면 0) */
  base: number;
  /** 용도 불분명 금액에서 빼 주는 금액 */
  allowance: number;
  /** 상속재산에 가산되는 금액 */
  added: number;
}

export type LumpSumReason = 'notFiled' | 'spouseOnly' | 'lumpSum' | 'personal';

export interface InheritanceResult {
  notes: InheritanceNote[];
  filingDeadline: string;
  spouseDivisionDeadline: string;
  /** 배우자 법정상속분 */
  spouseLegalShare: number;

  // B. 과세가액
  assetTotal: number;
  /** 질문에서 더해진 상속재산 */
  questionAssetTotal: number;
  estateBase: number;
  presumed: PresumedResult[];
  presumedTotal: number;
  grossEstate: number;
  exempt: number;
  publicCharges: number;
  debts: number;
  funeral: number;
  afterDeductions: number;
  priorRows: InheritancePriorRow[];
  priorHeirTotal: number;
  priorSpouseTotal: number;
  priorNonHeirTotal: number;
  /** 합산배제·비과세·기간 경과 등으로 빠진 금액 */
  priorExcludedTotal: number;
  priorAdded: number;
  taxableEstate: number;

  // C. 상속공제
  basicDeduction: number;
  childDeduction: number;
  minorDeduction: number;
  elderlyDeduction: number;
  disabledDeduction: number;
  personalTotal: number;
  lumpSumApplied: number;
  lumpSumReason: LumpSumReason;
  spouseActual: number;
  spouseLimit: number;
  spouseDeduction: number;
  financialGross: number;
  netFinancial: number;
  financialDeduction: number;
  cohabitDeduction: number;
  deductionTotal: number;
  deductionLimit: number;
  deductionApplied: number;
  taxBase: number;

  // D. 세액
  taxBeforeCredit: number;
  generationSurcharge: number;
  giftTaxCredit: number;
  reinheritRate: number;
  reinheritCredit: number;
  filingCredit: number;
  tax: number;
  topRate: number;

  // E. 양도세 계산기 연계
  houseValue: number;
  spouseHouseShare: number;
  /** 주택 평가액을 1억 원 올릴 때 상속세 증가 (참고) */
  taxPerHundredMillion: number;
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

const pair = (value?: AmountPair): AmountPair => ({
  amount: value?.amount || 0,
  spouse: value?.spouse || 0,
});

export function calculateInheritanceTax(
  input: InheritanceInput,
  params: GiftTaxParams = GIFT_TAX_PARAMS,
): InheritanceResult {
  const p = params.inheritance;
  const spouse = input.spouseAlive;
  const heirsCount = (input.children || 0) > 0 ? input.children : input.ascendants || 0;
  const spouseLegalShare = !spouse ? 0 : heirsCount === 0 ? 1 : 1.5 / (1.5 + heirsCount);

  // ── B. 상속세 과세가액
  const assetTotal = ASSETS.reduce((acc, item) => acc + pair(input.assets[item.key]).amount, 0);
  const assetSpouse = ASSETS.reduce((acc, item) => acc + pair(input.assets[item.key]).spouse, 0);
  const sumQuestions = (category: QuestionCategory, field: keyof AmountPair) =>
    QUESTIONS.filter((item) => item.category === category).reduce(
      (acc, item) => acc + pair(input.questions[item.key])[field],
      0,
    );
  const questionAssetTotal = sumQuestions('상속재산', 'amount');
  const estateBase = assetTotal + questionAssetTotal;

  const presumed: PresumedResult[] = (['cash', 'realEstate', 'other', 'debt'] as PresumedKey[]).map(
    (key) => {
      const row = input.presumed[key] || { oneYear: 0, twoYears: 0, unknown: 0 };
      const base =
        (row.twoYears || 0) >= p.presumedTwoYears
          ? row.twoYears
          : (row.oneYear || 0) >= p.presumedOneYear
            ? row.oneYear
            : 0;
      if (base === 0) return { key, base: 0, allowance: 0, added: 0 };
      const allowance = Math.min(base * p.presumedRatio, p.presumedCap);
      const unknown = row.unknown || 0;
      return { key, base, allowance, added: unknown < allowance ? 0 : unknown - allowance };
    },
  );
  const presumedTotal = presumed.reduce((acc, item) => acc + item.added, 0);
  const grossEstate = estateBase + presumedTotal;
  const exempt = input.exemptAmount || 0;
  const publicCharges = pair(input.publicCharges).amount + sumQuestions('공과금', 'amount');
  const bankDebt = pair(input.bankDebt).amount;
  const debts =
    bankDebt + pair(input.leaseDeposit).amount + pair(input.otherDebt).amount + sumQuestions('채무', 'amount');
  const funeral =
    Math.min(Math.max(input.funeral || 0, p.funeralMinimum), p.funeralCap) +
    Math.min(input.columbarium || 0, p.columbariumCap);
  const afterDeductions = Math.max(0, grossEstate - exempt - publicCharges - debts - funeral);

  const priorRows: InheritancePriorRow[] = input.priorGifts.map((gift, index) => {
    const value = priorGiftValue(gift, params);
    const limit = gift.party === '상속인이 아닌 사람' ? 5 : 10;
    return { index, gift, value, status: priorGiftStatus(gift, value, input.deathDate, limit) };
  });
  const sumPrior = (party: string) =>
    priorRows
      .filter((row) => row.status === 'Y' && row.gift.party === party)
      .reduce((acc, row) => acc + row.value, 0);
  const priorSpouseTotal = sumPrior('배우자');
  const priorHeirTotal = priorSpouseTotal + sumPrior('상속인(배우자 외)');
  const priorNonHeirTotal = sumPrior('상속인이 아닌 사람');
  const priorAllValue = priorRows.reduce((acc, row) => acc + row.value, 0);
  const priorAdded = priorHeirTotal + priorNonHeirTotal;
  const priorExcludedTotal = priorAllValue - priorAdded;
  const taxableEstate = afterDeductions + priorAdded;

  // ── C. 상속공제
  const basicDeduction = p.basicDeduction;
  const childDeduction = (input.children || 0) * p.childDeduction;
  const minorDeduction = (input.minorYears || 0) * p.minorDeductionPerYear;
  const elderlyDeduction = (input.elderlyCount || 0) * p.elderlyDeduction;
  const disabledDeduction = input.disabledDeduction || 0;
  const personalTotal =
    basicDeduction + childDeduction + minorDeduction + elderlyDeduction + disabledDeduction;
  let lumpSumApplied: number;
  let lumpSumReason: LumpSumReason;
  if (!input.filed) {
    lumpSumApplied = p.lumpSumDeduction;
    lumpSumReason = 'notFiled';
  } else if (spouse && heirsCount === 0) {
    lumpSumApplied = personalTotal;
    lumpSumReason = 'spouseOnly';
  } else if (personalTotal > p.lumpSumDeduction) {
    lumpSumApplied = personalTotal;
    lumpSumReason = 'personal';
  } else {
    lumpSumApplied = p.lumpSumDeduction;
    lumpSumReason = 'lumpSum';
  }

  const spouseActual = Math.max(
    0,
    assetSpouse +
      sumQuestions('상속재산', 'spouse') -
      (pair(input.publicCharges).spouse +
        pair(input.bankDebt).spouse +
        pair(input.leaseDeposit).spouse +
        pair(input.otherDebt).spouse) -
      sumQuestions('채무', 'spouse') -
      sumQuestions('공과금', 'spouse'),
  );
  const bequest = input.bequestToNonHeir || 0;
  const spouseLimit = !spouse
    ? 0
    : Math.min(
        p.spouseMaximum,
        Math.max(
          0,
          (grossEstate - exempt - publicCharges - debts - bequest + priorHeirTotal) * spouseLegalShare -
            (input.spouseGiftTaxBase || 0),
        ),
      );
  const spouseDeduction = !spouse
    ? 0
    : input.spouseDivided
      ? Math.max(p.spouseMinimum, Math.min(spouseActual, spouseLimit))
      : p.spouseMinimum;

  const financialGross = ASSETS.filter((item) => item.financial === 'included').reduce(
    (acc, item) => acc + pair(input.assets[item.key]).amount,
    0,
  );
  const netFinancial = Math.max(0, financialGross - bankDebt);
  const financialDeduction =
    netFinancial <= p.financialSmall
      ? netFinancial
      : Math.min(p.financialCap, Math.max(netFinancial * p.financialRate, p.financialSmall));
  const cohabitDeduction = input.cohabitHouse
    ? Math.min(p.cohabitHouseCap, Math.max(0, (input.cohabitHouseValue || 0) - (input.cohabitHouseDebt || 0)))
    : 0;
  const deductionTotal = lumpSumApplied + spouseDeduction + financialDeduction + cohabitDeduction;
  const overLimit = taxableEstate > p.priorGiftLimitOver;
  const deductionLimit = Math.max(
    0,
    taxableEstate - bequest - (input.renounced || 0) - (overLimit ? input.priorNetOfDeduction || 0 : 0),
  );
  const deductionApplied = Math.min(deductionTotal, deductionLimit);
  const taxBase = Math.max(0, taxableEstate - deductionApplied);

  // ── D. 세액
  const taxBeforeCredit = progressive(taxBase, params.brackets);
  const gs = params.generationSkip;
  const grandchildAmount = input.grandchildAmount || 0;
  const surchargeBase = grossEstate + priorHeirTotal;
  const generationSurcharge =
    grandchildAmount === 0 || surchargeBase === 0
      ? 0
      : taxBeforeCredit *
        Math.min(1, grandchildAmount / surchargeBase) *
        (input.grandchildMinorLarge ? gs.minorLargeRate : gs.rate);
  const giftTaxCredit =
    !overLimit || taxBase === 0
      ? 0
      : Math.min(
          input.priorGiftTax || 0,
          taxBeforeCredit * Math.min(1, (input.priorNetOfDeduction || 0) / taxBase),
        );
  let reinheritRate = 0;
  if (input.previousDeathDate) {
    const years = fullYearsBetween(input.previousDeathDate, input.deathDate);
    reinheritRate = years >= 10 ? 0 : 1 - 0.1 * years;
  }
  const reinheritCredit =
    reinheritRate === 0 || !input.previousTotalValue
      ? 0
      : Math.min(
          Math.max(0, taxBeforeCredit - giftTaxCredit),
          (((input.previousTax || 0) * (input.previousReinheritedValue || 0)) / input.previousTotalValue) *
            reinheritRate,
        );
  const filingCredit = input.filed
    ? Math.max(0, taxBeforeCredit + generationSurcharge - giftTaxCredit - reinheritCredit) *
      params.filingCreditRate
    : 0;
  const tax = Math.max(
    0,
    taxBeforeCredit + generationSurcharge - giftTaxCredit - reinheritCredit - filingCredit,
  );
  let topRate = 0;
  if (taxBase !== 0) {
    for (const bracket of params.brackets) if (bracket.over <= taxBase - 1) topRate = bracket.rate;
  }

  const houseValue = pair(input.assets.house).amount;

  // ── A. 확인·상담 사유 (6행)
  const notes: InheritanceNote[] = [];
  if (!input.resident) notes.push('nonResident');
  if (input.specialCase) notes.push('specialCase');
  if (houseValue > 0 && input.houseMethod === '기준시가') notes.push('houseStandardPrice');
  if (houseValue > 0 && !input.houseMethod) notes.push('houseMethodMissing');
  if (pair(input.assets.otherRealEstate).amount > 0 && input.otherRealEstateMethod === '기준시가')
    notes.push('otherStandardPrice');
  if (spouse && !input.spouseDivided) notes.push('spouseNotDivided');
  if (!input.filed) notes.push('notFiled');
  if (presumedTotal > 0) notes.push('presumed');
  if (deductionTotal > deductionLimit) notes.push('deductionOverLimit');
  if (assetSpouse > assetTotal) notes.push('spouseOverTotal');
  if (priorExcludedTotal > 0) notes.push('priorExcluded');

  return {
    notes,
    filingDeadline: endOfMonth(input.deathDate, 6),
    spouseDivisionDeadline: endOfMonth(input.deathDate, 15),
    spouseLegalShare,
    assetTotal,
    questionAssetTotal,
    estateBase,
    presumed,
    presumedTotal,
    grossEstate,
    exempt,
    publicCharges,
    debts,
    funeral,
    afterDeductions,
    priorRows,
    priorHeirTotal,
    priorSpouseTotal,
    priorNonHeirTotal,
    priorExcludedTotal,
    priorAdded,
    taxableEstate,
    basicDeduction,
    childDeduction,
    minorDeduction,
    elderlyDeduction,
    disabledDeduction,
    personalTotal,
    lumpSumApplied,
    lumpSumReason,
    spouseActual,
    spouseLimit,
    spouseDeduction,
    financialGross,
    netFinancial,
    financialDeduction,
    cohabitDeduction,
    deductionTotal,
    deductionLimit,
    deductionApplied,
    taxBase,
    taxBeforeCredit,
    generationSurcharge,
    giftTaxCredit,
    reinheritRate,
    reinheritCredit,
    filingCredit,
    tax,
    topRate,
    houseValue,
    spouseHouseShare: houseValue === 0 ? 0 : pair(input.assets.house).spouse / houseValue,
    taxPerHundredMillion: 100_000_000 * topRate * (1 - (input.filed ? params.filingCreditRate : 0)),
  };
}

const emptyPair = (): AmountPair => ({ amount: 0, spouse: 0 });

export function emptyInheritanceInput(): InheritanceInput {
  return {
    deathDate: '',
    resident: true,
    spouseAlive: true,
    children: 0,
    ascendants: 0,
    minorYears: 0,
    elderlyCount: 0,
    disabledDeduction: 0,
    spouseDivided: true,
    filed: true,
    specialCase: false,
    assets: Object.fromEntries(ASSETS.map((item) => [item.key, emptyPair()])) as Record<AssetKey, AmountPair>,
    houseMethod: '',
    otherRealEstateMethod: '',
    exemptAmount: 0,
    questions: Object.fromEntries(QUESTIONS.map((item) => [item.key, emptyPair()])) as Record<
      QuestionKey,
      AmountPair
    >,
    presumed: {
      cash: { oneYear: 0, twoYears: 0, unknown: 0 },
      realEstate: { oneYear: 0, twoYears: 0, unknown: 0 },
      other: { oneYear: 0, twoYears: 0, unknown: 0 },
      debt: { oneYear: 0, twoYears: 0, unknown: 0 },
    },
    publicCharges: emptyPair(),
    bankDebt: emptyPair(),
    leaseDeposit: emptyPair(),
    otherDebt: emptyPair(),
    funeral: 0,
    columbarium: 0,
    priorGifts: [],
    spouseGiftTaxBase: 0,
    priorNetOfDeduction: 0,
    priorGiftTax: 0,
    cohabitHouse: false,
    cohabitHouseValue: 0,
    cohabitHouseDebt: 0,
    bequestToNonHeir: 0,
    renounced: 0,
    grandchildAmount: 0,
    grandchildMinorLarge: false,
    previousDeathDate: '',
    previousTax: 0,
    previousReinheritedValue: 0,
    previousTotalValue: 0,
  };
}
