import React, { useMemo, useState } from 'react';
import { CalculatorMeta } from '../data/calculators';
import { GIFT_TAX_PARAMS } from '../data/giftTaxParams';
import {
  AmountPair,
  AssetKey,
  ASSETS,
  calculateInheritanceTax,
  emptyInheritanceInput,
  HEIR_CLASSES,
  InheritanceInput,
  InheritanceNote,
  InheritanceResult,
  PresumedKey,
  QuestionKey,
  QUESTIONS,
  VALUATION_METHODS,
} from '../lib/inheritanceTax';
import {
  CalcHeader,
  ConsultFooter,
  Designer,
  EmptyOrErrors,
  formatKoreanDate,
  formatRate,
  NoteBox,
  PriorGiftEditor,
  PriorGiftForm,
  priorGiftReflectRow,
  ReflectList,
  ReflectRow,
  ResetBar,
  ResultRow,
  RowList,
  SelectField,
  toPriorGiftInput,
  UnitField,
  YesNoCard,
} from './calcUi';
import { DateField, formatPercent, formatWon, MoneyField, toNumber } from './ReconstructionCgtCalculator';

interface PairForm {
  on: boolean;
  amount: string;
  spouse: string;
}
interface PresumedForm {
  oneYear: string;
  twoYears: string;
  unknown: string;
}

interface FormState {
  deathDate: string;
  resident: boolean;
  spouseAlive: boolean;
  children: string;
  ascendants: string;
  minorYears: string;
  elderlyCount: string;
  disabledDeduction: string;
  spouseDivided: boolean;
  filed: boolean;
  specialCase: boolean;
  assets: Record<AssetKey, PairForm>;
  houseMethod: string;
  otherRealEstateMethod: string;
  exemptAmount: string;
  questions: Record<QuestionKey, PairForm>;
  hasPrior: boolean;
  priorGifts: PriorGiftForm[];
  spouseGiftTaxBase: string;
  priorNetOfDeduction: string;
  priorGiftTax: string;
  hasPresumed: boolean;
  presumed: Record<PresumedKey, PresumedForm>;
  publicCharges: PairForm;
  bankDebt: PairForm;
  leaseDeposit: PairForm;
  otherDebt: PairForm;
  funeral: string;
  columbarium: string;
  cohabitHouse: boolean;
  cohabitHouseValue: string;
  cohabitHouseDebt: string;
  bequestToNonHeir: string;
  renounced: string;
  hasGrandchild: boolean;
  grandchildAmount: string;
  grandchildMinorLarge: boolean;
  hasReinherit: boolean;
  previousDeathDate: string;
  previousTax: string;
  previousReinheritedValue: string;
  previousTotalValue: string;
}

const emptyPairForm = (): PairForm => ({ on: false, amount: '', spouse: '' });
const emptyPresumed = (): PresumedForm => ({ oneYear: '', twoYears: '', unknown: '' });

const initialForm = (): FormState => ({
  deathDate: '',
  resident: true,
  spouseAlive: true,
  children: '',
  ascendants: '',
  minorYears: '',
  elderlyCount: '',
  disabledDeduction: '',
  spouseDivided: true,
  filed: true,
  specialCase: false,
  assets: Object.fromEntries(ASSETS.map((item) => [item.key, emptyPairForm()])) as Record<AssetKey, PairForm>,
  houseMethod: '',
  otherRealEstateMethod: '',
  exemptAmount: '',
  questions: Object.fromEntries(QUESTIONS.map((item) => [item.key, emptyPairForm()])) as Record<
    QuestionKey,
    PairForm
  >,
  hasPrior: false,
  priorGifts: [],
  spouseGiftTaxBase: '',
  priorNetOfDeduction: '',
  priorGiftTax: '',
  hasPresumed: false,
  presumed: { cash: emptyPresumed(), realEstate: emptyPresumed(), other: emptyPresumed(), debt: emptyPresumed() },
  publicCharges: emptyPairForm(),
  bankDebt: emptyPairForm(),
  leaseDeposit: emptyPairForm(),
  otherDebt: emptyPairForm(),
  funeral: '',
  columbarium: '',
  cohabitHouse: false,
  cohabitHouseValue: '',
  cohabitHouseDebt: '',
  bequestToNonHeir: '',
  renounced: '',
  hasGrandchild: false,
  grandchildAmount: '',
  grandchildMinorLarge: false,
  hasReinherit: false,
  previousDeathDate: '',
  previousTax: '',
  previousReinheritedValue: '',
  previousTotalValue: '',
});

const PRESUMED_LABEL: Record<PresumedKey, { label: string; hint: string }> = {
  cash: { label: '현금·예금·유가증권의 인출·처분', hint: '예금은 인출액에서 같은 기간 다시 입금한 금액을 뺍니다.' },
  realEstate: { label: '부동산·부동산에 관한 권리의 처분', hint: '실제로 받은 처분대금' },
  other: { label: '그 밖의 재산의 처분', hint: '' },
  debt: { label: '새로 진 채무', hint: '대출 등으로 빌린 금액' },
};

function buildInput(form: FormState): InheritanceInput {
  const spouse = form.spouseAlive;
  const toPair = (pair: PairForm, always = true): AmountPair =>
    always || pair.on
      ? { amount: toNumber(pair.amount), spouse: spouse ? toNumber(pair.spouse) : 0 }
      : { amount: 0, spouse: 0 };
  const base = emptyInheritanceInput();
  const presumedOf = (key: PresumedKey) =>
    form.hasPresumed
      ? {
          oneYear: toNumber(form.presumed[key].oneYear),
          twoYears: toNumber(form.presumed[key].twoYears),
          unknown: toNumber(form.presumed[key].unknown),
        }
      : base.presumed[key];
  return {
    ...base,
    deathDate: form.deathDate,
    resident: form.resident,
    spouseAlive: spouse,
    children: toNumber(form.children),
    ascendants: toNumber(form.children) > 0 ? 0 : toNumber(form.ascendants),
    minorYears: toNumber(form.minorYears),
    elderlyCount: toNumber(form.elderlyCount),
    disabledDeduction: toNumber(form.disabledDeduction),
    spouseDivided: form.spouseDivided,
    filed: form.filed,
    specialCase: form.specialCase,
    assets: Object.fromEntries(ASSETS.map((item) => [item.key, toPair(form.assets[item.key])])) as Record<
      AssetKey,
      AmountPair
    >,
    houseMethod: form.houseMethod,
    otherRealEstateMethod: form.otherRealEstateMethod,
    exemptAmount: toNumber(form.exemptAmount),
    questions: Object.fromEntries(
      QUESTIONS.map((item) => [item.key, toPair(form.questions[item.key], false)]),
    ) as Record<QuestionKey, AmountPair>,
    presumed: {
      cash: presumedOf('cash'),
      realEstate: presumedOf('realEstate'),
      other: presumedOf('other'),
      debt: presumedOf('debt'),
    },
    publicCharges: toPair(form.publicCharges),
    bankDebt: toPair(form.bankDebt),
    leaseDeposit: toPair(form.leaseDeposit),
    otherDebt: toPair(form.otherDebt),
    funeral: toNumber(form.funeral),
    columbarium: toNumber(form.columbarium),
    priorGifts: form.hasPrior ? form.priorGifts.map(toPriorGiftInput) : [],
    spouseGiftTaxBase: form.hasPrior ? toNumber(form.spouseGiftTaxBase) : 0,
    priorNetOfDeduction: form.hasPrior ? toNumber(form.priorNetOfDeduction) : 0,
    priorGiftTax: form.hasPrior ? toNumber(form.priorGiftTax) : 0,
    cohabitHouse: form.cohabitHouse,
    cohabitHouseValue: toNumber(form.cohabitHouseValue),
    cohabitHouseDebt: toNumber(form.cohabitHouseDebt),
    bequestToNonHeir: toNumber(form.bequestToNonHeir),
    renounced: toNumber(form.renounced),
    grandchildAmount: form.hasGrandchild ? toNumber(form.grandchildAmount) : 0,
    grandchildMinorLarge: form.hasGrandchild && form.grandchildMinorLarge,
    previousDeathDate: form.hasReinherit ? form.previousDeathDate : '',
    previousTax: form.hasReinherit ? toNumber(form.previousTax) : 0,
    previousReinheritedValue: form.hasReinherit ? toNumber(form.previousReinheritedValue) : 0,
    previousTotalValue: form.hasReinherit ? toNumber(form.previousTotalValue) : 0,
  };
}

function validate(form: FormState, input: InheritanceInput): string[] {
  const errors: string[] = [];
  if (!form.deathDate) errors.push('상속개시일을 입력해 주세요.');
  const total =
    ASSETS.reduce((acc, item) => acc + input.assets[item.key].amount, 0) +
    QUESTIONS.filter((item) => item.category === '상속재산').reduce(
      (acc, item) => acc + input.questions[item.key].amount,
      0,
    );
  if (!(total > 0) && input.priorGifts.length === 0) errors.push('상속재산을 한 가지 이상 입력해 주세요.');
  if (form.hasReinherit && form.previousDeathDate && form.deathDate && form.previousDeathDate > form.deathDate)
    errors.push('전 상속개시일이 이번 상속개시일보다 늦습니다.');
  return errors;
}

const NOTE_LABEL: Record<InheritanceNote, string> = {
  nonResident: '피상속인이 비거주자이면 공제 대부분이 적용되지 않습니다. 상담이 필요합니다.',
  specialCase: '가업·영농상속공제, 공익법인 출연은 이 계산기의 범위 밖입니다. 상담이 필요합니다.',
  houseStandardPrice:
    '주택을 기준시가로 평가했습니다. 매매사례가액이나 감정가액 같은 시가가 있으면 그 금액으로 평가해야 합니다.',
  houseMethodMissing: '주택의 평가 방법을 골라 주세요. 평가액이 나중에 양도세의 취득가액이 됩니다.',
  otherStandardPrice: '그 밖의 부동산을 기준시가로 평가했습니다. 시가가 있는지 확인이 필요합니다.',
  spouseNotDivided: '배우자 상속재산을 기한까지 분할·등기하지 않으면 배우자공제는 5억 원만 적용됩니다.',
  notFiled: '신고기한 안에 신고하지 않으면 일괄공제 5억 원만 적용되고 신고세액공제가 없습니다.',
  presumed: '사망 전 인출·처분액 중 용도를 밝히지 못한 금액이 상속재산에 더해졌습니다. 소명 자료를 준비해야 합니다.',
  deductionOverLimit: '',
  spouseOverTotal: '배우자가 받는 금액이 재산 합계보다 큽니다. 입력을 확인해 주세요.',
  priorExcluded: '',
};

function estateRows(r: InheritanceResult): ResultRow[] {
  const rows: ResultRow[] = [
    {
      label: '상속재산가액',
      value: formatWon(r.estateBase),
      note:
        r.questionAssetTotal > 0
          ? `재산 종류별 ${formatWon(r.assetTotal)} + 놓치기 쉬운 재산 ${formatWon(r.questionAssetTotal)}`
          : '보험금·퇴직금·신탁재산 포함',
    },
  ];
  if (r.presumedTotal > 0)
    rows.push({ label: '추정상속재산', value: `+ ${formatWon(r.presumedTotal)}`, note: '사망 전 인출·처분액 중 용도 불분명분' });
  if (r.exempt > 0) rows.push({ label: '비과세·과세가액 불산입', value: `− ${formatWon(r.exempt)}` });
  rows.push(
    { label: '공과금', value: `− ${formatWon(r.publicCharges)}` },
    { label: '채무', value: `− ${formatWon(r.debts)}`, note: '증명된 채무만 공제됩니다.' },
    {
      label: '장례비용',
      value: `− ${formatWon(r.funeral)}`,
      note: '500만 원 미만이면 500만 원, 1천만 원 초과면 1천만 원. 봉안시설·자연장지는 500만 원까지 따로',
    },
  );
  if (r.priorAdded > 0)
    rows.push({
      label: '사전증여재산',
      value: `+ ${formatWon(r.priorAdded)}`,
      note: '상속인에게 10년, 상속인이 아닌 사람에게 5년 안에 증여한 재산',
    });
  rows.push({ label: '상속세 과세가액', value: formatWon(r.taxableEstate), strong: true });
  return rows;
}

function deductionRows(r: InheritanceResult, input: InheritanceInput): ReflectRow[] {
  const rows: ReflectRow[] = [];
  const personal = `기초공제 2억 원 + 인적공제 ${formatWon(r.personalTotal - r.basicDeduction)} = ${formatWon(r.personalTotal)}`;
  rows.push({
    key: 'lump',
    label: r.lumpSumReason === 'personal' || r.lumpSumReason === 'spouseOnly' ? '기초공제 + 인적공제' : '일괄공제',
    applied: formatWon(r.lumpSumApplied),
    status: '적용',
    tone: 'in',
    reason:
      r.lumpSumReason === 'notFiled'
        ? '신고하지 않으면 일괄공제 5억 원만 적용됩니다.'
        : r.lumpSumReason === 'spouseOnly'
          ? `배우자가 단독으로 상속받으면 일괄공제를 쓸 수 없습니다. ${personal}`
          : r.lumpSumReason === 'personal'
            ? `${personal}. 일괄공제 5억 원보다 커서 이쪽을 적용했습니다.`
            : `${personal}. 일괄공제 5억 원이 더 커서 일괄공제를 적용했습니다.`,
  });
  if (input.spouseAlive) {
    rows.push({
      key: 'spouse',
      label: '배우자 상속공제',
      applied: formatWon(r.spouseDeduction),
      status: '적용',
      tone: 'in',
      reason: !input.spouseDivided
        ? '분할기한까지 분할·등기하지 않아 최소 금액 5억 원만 적용했습니다.'
        : `배우자가 실제 상속받은 금액 ${formatWon(r.spouseActual)}과 한도 ${formatWon(r.spouseLimit)}(법정상속분 ${formatPercent(r.spouseLegalShare)} 기준, 최대 30억 원) 중 작은 금액. 5억 원보다 적으면 5억 원을 공제합니다.`,
    });
  } else {
    rows.push({
      key: 'spouse',
      label: '배우자 상속공제',
      applied: formatWon(0),
      status: '적용 안 됨',
      tone: 'out',
      reason: '배우자가 없으면 적용되지 않습니다.',
    });
  }
  rows.push({
    key: 'financial',
    label: '금융재산 상속공제',
    applied: formatWon(r.financialDeduction),
    status: r.financialDeduction > 0 ? '적용' : '적용 안 됨',
    tone: r.financialDeduction > 0 ? 'in' : 'out',
    reason: `대상 금융재산 ${formatWon(r.financialGross)} − 금융회사 채무 = 순금융재산 ${formatWon(r.netFinancial)}. 2천만 원 이하는 전액, 초과하면 20%(최소 2천만 원, 최대 2억 원)`,
  });
  rows.push({
    key: 'cohabit',
    label: '동거주택 상속공제',
    applied: formatWon(r.cohabitDeduction),
    status: r.cohabitDeduction > 0 ? '적용' : '적용 안 됨',
    tone: r.cohabitDeduction > 0 ? 'in' : 'out',
    reason: input.cohabitHouse
      ? '주택가액에서 담보채무를 뺀 금액, 6억 원 한도'
      : '요건(직계비속이 10년 이상 계속 동거, 1세대 1주택, 무주택 상속인)에 해당한다고 답하지 않았습니다.',
  });
  if (r.deductionTotal > r.deductionLimit) {
    rows.push({
      key: 'limit',
      label: '공제 적용 한도',
      applied: formatWon(r.deductionApplied),
      status: '한도 초과',
      tone: 'warn',
      reason: `공제 합계 ${formatWon(r.deductionTotal)}가 한도 ${formatWon(r.deductionLimit)}를 넘어 한도까지만 공제했습니다. 한도는 과세가액에서 상속인이 아닌 자에게 유증한 재산, 상속 포기로 다음 순위가 받은 재산, 사전증여재산(과세가액 5억 원 초과 시)을 뺀 금액입니다.`,
    });
  }
  return rows;
}

function taxRows(r: InheritanceResult, filed: boolean): ResultRow[] {
  const rows: ResultRow[] = [
    { label: '상속세 과세가액', value: formatWon(r.taxableEstate) },
    { label: '상속공제', value: `− ${formatWon(r.deductionApplied)}` },
    { label: '상속세 과세표준', value: formatWon(r.taxBase) },
    {
      label: '산출세액',
      value: formatWon(r.taxBeforeCredit),
      note: r.topRate > 0 ? `최고 구간 세율 ${formatRate(r.topRate)}` : undefined,
    },
  ];
  if (r.generationSurcharge > 0)
    rows.push({
      label: '세대생략 할증',
      value: `+ ${formatWon(r.generationSurcharge)}`,
      note: '손자녀 등이 받는 재산 비율만큼 30%(미성년자가 20억 원 초과로 받으면 40%)를 더합니다.',
    });
  if (r.giftTaxCredit > 0)
    rows.push({ label: '증여세액공제', value: `− ${formatWon(r.giftTaxCredit)}`, note: '사전증여 때 낸 증여세' });
  if (r.reinheritCredit > 0)
    rows.push({
      label: '단기 재상속 세액공제',
      value: `− ${formatWon(r.reinheritCredit)}`,
      note: `공제율 ${formatPercent(r.reinheritRate)}`,
    });
  rows.push(
    {
      label: '신고세액공제',
      value: `− ${formatWon(r.filingCredit)}`,
      note: filed ? '신고기한 안에 신고하면 3%' : '신고하지 않으면 공제가 없습니다.',
    },
    { label: '납부할 상속세', value: formatWon(r.tax), strong: true },
  );
  return rows;
}

interface Props {
  calculator: CalculatorMeta;
}

export default function InheritanceTaxCalculator({ calculator }: Props) {
  const [form, setForm] = useState<FormState>(initialForm);
  const [touched, setTouched] = useState(false);
  const update = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setTouched(true);
    setForm((prev) => ({ ...prev, [key]: value }));
  };
  const updateAsset = (key: AssetKey, field: keyof PairForm, value: string) =>
    update('assets', { ...form.assets, [key]: { ...form.assets[key], [field]: value } });
  const updateQuestion = (key: QuestionKey, patch: Partial<PairForm>) =>
    update('questions', { ...form.questions, [key]: { ...form.questions[key], ...patch } });
  const updatePair = (
    key: 'publicCharges' | 'bankDebt' | 'leaseDeposit' | 'otherDebt',
    field: keyof PairForm,
    value: string,
  ) => update(key, { ...form[key], [field]: value });
  const updatePresumed = (key: PresumedKey, field: keyof PresumedForm, value: string) =>
    update('presumed', { ...form.presumed, [key]: { ...form.presumed[key], [field]: value } });

  const input = useMemo(() => buildInput(form), [form]);
  const errors = useMemo(() => validate(form, input), [form, input]);
  const result = useMemo(() => (errors.length === 0 ? calculateInheritanceTax(input) : null), [input, errors]);

  const spouse = form.spouseAlive;
  const noChildren = toNumber(form.children) === 0;

  const financialRows: ReflectRow[] = result
    ? ASSETS.filter((item) => input.assets[item.key].amount > 0).map((item) => ({
        key: item.key,
        label: item.label,
        applied: formatWon(input.assets[item.key].amount),
        status:
          item.financial === 'included'
            ? '금융재산공제 대상'
            : item.financial === 'excluded'
              ? '금융재산공제 제외'
              : '금융재산공제 대상 아님',
        tone: item.financial === 'included' ? 'in' : item.financial === 'excluded' ? 'warn' : 'out',
        reason: item.financial === 'excluded' ? item.hint : undefined,
      }))
    : [];
  const questionRows: ReflectRow[] = result
    ? QUESTIONS.filter((item) => input.questions[item.key].amount > 0).map((item) => ({
        key: item.key,
        label: item.question,
        applied: `${item.category === '상속재산' ? '+' : '−'} ${formatWon(input.questions[item.key].amount)}`,
        status: item.category === '상속재산' ? '상속재산에 포함' : `${item.category}로 차감`,
        tone: 'in' as const,
        reason: item.point,
      }))
    : [];
  const presumedRows: ReflectRow[] = result
    ? result.presumed
        .filter((item) => {
          const row = input.presumed[item.key];
          return row.oneYear > 0 || row.twoYears > 0;
        })
        .map((item) => {
          const row = input.presumed[item.key];
          return {
            key: item.key,
            label: PRESUMED_LABEL[item.key].label,
            input: `1년 내 ${formatWon(row.oneYear)} · 2년 내 ${formatWon(row.twoYears)}`,
            applied: `+ ${formatWon(item.added)}`,
            status: item.base === 0 ? '기준 미달' : item.added > 0 ? '상속재산에 가산' : '가산하지 않음',
            tone: item.added > 0 ? ('in' as const) : ('out' as const),
            reason:
              item.base === 0
                ? '1년 내 2억 원, 2년 내 5억 원에 못 미쳐 추정하지 않습니다.'
                : `용도 불분명 ${formatWon(row.unknown)} − ${formatWon(item.allowance)}(처분·인출액의 20%와 2억 원 중 작은 금액)${
                    item.added > 0 ? '' : ': 이 금액에 못 미쳐 추정하지 않습니다.'
                  }`,
          };
        })
    : [];
  const notes = result ? result.notes.map((note) => NOTE_LABEL[note]).filter((text) => text !== '') : [];

  return (
    <div className="bg-stone-50 py-14 sm:py-20">
      <div className="max-w-4xl mx-auto px-6 sm:px-8">
        <CalcHeader
          calculator={calculator}
          intro="상속세를 계산합니다. 안심상속 조회에 나오지 않아 놓치기 쉬운 재산과 채무, 생전에 준 돈과 재산, 사망 전에 인출한 돈이 상속세에 어떻게 반영되는지를 질문에 답하면서 확인할 수 있습니다."
          badge={`${GIFT_TAX_PARAMS.basisLabel} · 피상속인이 거주자인 경우`}
        />

        <section
          aria-label="계산 조건 입력"
          className="bg-white border border-stone-200 rounded-xl p-6 sm:p-8 shadow-sm space-y-10"
        >
          <fieldset>
            <legend className="text-sm font-semibold text-stone-900 mb-4">1. 기본 사항</legend>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <DateField
                id="deathDate"
                label="상속개시일"
                hint="피상속인이 돌아가신 날. 신고기한과 사전증여 합산 기간의 기준입니다."
                value={form.deathDate}
                onChange={(value) => update('deathDate', value)}
              />
              <UnitField
                id="children"
                label="자녀 수"
                hint="태아 포함. 자녀공제와 배우자 법정상속분 계산에 씁니다."
                unit="명"
                value={form.children}
                onChange={(value) => update('children', value)}
              />
              {noChildren && (
                <UnitField
                  id="ascendants"
                  label="자녀가 없을 때: 직계존속 수"
                  hint="피상속인의 부모 등. 배우자 법정상속분 계산에 씁니다."
                  unit="명"
                  value={form.ascendants}
                  onChange={(value) => update('ascendants', value)}
                />
              )}
            </div>
            <div className="mt-5 space-y-3">
              <YesNoCard
                id="spouseAlive"
                question="배우자(법률상 배우자)가 살아 계신가요?"
                point="배우자가 있으면 최소 5억 원, 최대 30억 원의 배우자 상속공제가 있습니다."
                value={form.spouseAlive}
                onChange={(value) => update('spouseAlive', value)}
              >
                <YesNoCard
                  id="spouseDivided"
                  question="배우자가 받을 재산을 분할기한까지 나누고 등기·명의변경을 마칠 건가요?"
                  point="신고기한 다음 날부터 9개월 안에 마쳐야 실제 상속받은 금액을 공제받습니다. 못 하면 5억 원만 공제됩니다."
                  value={form.spouseDivided}
                  onChange={(value) => update('spouseDivided', value)}
                />
              </YesNoCard>
              <YesNoCard
                id="filed"
                question="신고기한 안에 신고하나요?"
                point="상속개시일이 속하는 달의 말일부터 6개월. 신고하지 않으면 일괄공제 5억 원만 적용되고 신고세액공제 3%가 없습니다."
                value={form.filed}
                onChange={(value) => update('filed', value)}
              />
            </div>
            <details className="mt-5">
              <summary className="cursor-pointer text-xs sm:text-sm font-semibold text-[#142d54]">
                인적공제와 그 밖의 사항 (해당할 때만)
              </summary>
              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-5">
                <UnitField
                  id="minorYears"
                  label="미성년자공제 연수 합계"
                  hint="상속인(배우자 제외)·동거가족 중 미성년자별로 19세까지 남은 연수의 합. 1년 미만은 1년. 1년에 1천만 원."
                  unit="년"
                  value={form.minorYears}
                  onChange={(value) => update('minorYears', value)}
                />
                <UnitField
                  id="elderlyCount"
                  label="65세 이상인 상속인·동거가족 수"
                  hint="배우자 제외. 1명에 5천만 원."
                  unit="명"
                  value={form.elderlyCount}
                  onChange={(value) => update('elderlyCount', value)}
                />
                <MoneyField
                  id="disabledDeduction"
                  label="장애인공제액"
                  hint="1천만 원 × 기대여명 연수를 직접 계산해 입력합니다."
                  value={form.disabledDeduction}
                  onChange={(value) => update('disabledDeduction', value)}
                />
              </div>
              <div className="mt-4 space-y-3">
                <YesNoCard
                  id="resident"
                  question="피상속인이 국내 거주자였나요?"
                  point="비거주자이면 공제 대부분이 적용되지 않습니다."
                  value={form.resident}
                  onChange={(value) => update('resident', value)}
                />
                <YesNoCard
                  id="specialCase"
                  question="가업상속공제, 영농상속공제, 공익법인 출연에 해당하나요?"
                  point="이 계산기의 범위 밖이므로 상담이 필요합니다."
                  value={form.specialCase}
                  onChange={(value) => update('specialCase', value)}
                />
              </div>
            </details>
          </fieldset>

          <fieldset>
            <legend className="text-sm font-semibold text-stone-900 mb-1">
              2. 상속재산 (상속개시일 현재 평가액)
            </legend>
            <p className="text-xs sm:text-sm text-stone-600 leading-relaxed mb-4">
              해당하는 재산만 금액을 적습니다.
              {spouse && ' 배우자가 받는 금액은 배우자 상속공제 계산에 씁니다.'} 국민연금 유족연금·반환일시금,
              공무원·군인·사학 유족연금, 산재 유족보상금은 상속재산이 아니므로 적지 않습니다.
            </p>
            <div className="space-y-4">
              {ASSETS.map((item) => (
                <div key={item.key} className="rounded-lg border border-stone-200 p-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
                    <p className="text-sm font-semibold text-stone-900">{item.label}</p>
                    <span
                      className={`rounded px-2 py-0.5 text-xs font-semibold ${
                        item.financial === 'included'
                          ? 'bg-[#eef2f6] text-[#142d54]'
                          : item.financial === 'excluded'
                            ? 'bg-amber-50 text-amber-800 border border-amber-200'
                            : 'bg-stone-100 text-stone-600'
                      }`}
                    >
                      {item.financial === 'included'
                        ? '금융재산공제 대상'
                        : item.financial === 'excluded'
                          ? '금융재산공제 제외'
                          : '금융재산공제 대상 아님'}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <MoneyField
                      id={`asset-${item.key}`}
                      label="평가액"
                      value={form.assets[item.key].amount}
                      onChange={(value) => updateAsset(item.key, 'amount', value)}
                    />
                    {spouse && (
                      <MoneyField
                        id={`asset-${item.key}-spouse`}
                        label="그중 배우자가 받는 금액"
                        value={form.assets[item.key].spouse}
                        onChange={(value) => updateAsset(item.key, 'spouse', value)}
                      />
                    )}
                    {(item.key === 'house' || item.key === 'otherRealEstate') && (
                      <SelectField
                        id={`method-${item.key}`}
                        label="평가 방법"
                        value={item.key === 'house' ? form.houseMethod : form.otherRealEstateMethod}
                        onChange={(value) =>
                          update(item.key === 'house' ? 'houseMethod' : 'otherRealEstateMethod', value)
                        }
                        options={[
                          { value: '', label: '선택' },
                          ...VALUATION_METHODS.map((method) => ({ value: method, label: method })),
                        ]}
                      />
                    )}
                  </div>
                  {item.hint && <p className="mt-2 text-xs text-stone-600 leading-relaxed">{item.hint}</p>}
                </div>
              ))}
            </div>
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-5">
              <MoneyField
                id="exemptAmount"
                label="위 금액에 포함된 비과세·과세가액 불산입 재산"
                hint="금양임야·묘토, 국가 등에 유증한 재산 등"
                value={form.exemptAmount}
                onChange={(value) => update('exemptAmount', value)}
              />
            </div>
          </fieldset>

          <fieldset>
            <legend className="text-sm font-semibold text-stone-900 mb-1">
              3. 놓치기 쉬운 재산과 채무
            </legend>
            <p className="text-xs sm:text-sm text-stone-600 leading-relaxed mb-4">
              금융회사 예금·대출, 부동산, 세금 체납은 안심상속 원스톱서비스로 조회됩니다. 아래는
              조회에 잘 나오지 않는 항목입니다. 위 2번에 이미 넣은 금액은 다시 적지 않습니다.
            </p>
            <div className="space-y-3">
              {QUESTIONS.map((item) => (
                <div key={item.key}>
                <YesNoCard
                  id={`q-${item.key}`}
                  question={item.question}
                  point={`${item.category === '상속재산' ? '[상속재산에 포함]' : `[${item.category}로 차감]`} ${item.point}`}
                  value={form.questions[item.key].on}
                  onChange={(value) => updateQuestion(item.key, { on: value })}
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <MoneyField
                      id={`q-${item.key}-amount`}
                      label="금액"
                      value={form.questions[item.key].amount}
                      onChange={(value) => updateQuestion(item.key, { amount: value })}
                    />
                    {spouse && (
                      <MoneyField
                        id={`q-${item.key}-spouse`}
                        label={item.category === '상속재산' ? '그중 배우자가 받는 금액' : '그중 배우자가 승계하는 금액'}
                        value={form.questions[item.key].spouse}
                        onChange={(value) => updateQuestion(item.key, { spouse: value })}
                      />
                    )}
                  </div>
                </YesNoCard>
                </div>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className="text-sm font-semibold text-stone-900 mb-3">
              4. 피상속인이 생전에 준 것 (사전증여)
            </legend>
            <YesNoCard
              id="hasPrior"
              question="피상속인이 생전에 가족이나 다른 사람에게 돈이나 재산을 준 적이 있나요?"
              point="상속인에게 10년, 상속인이 아닌 사람(손자녀, 며느리·사위 등)에게 5년 안에 증여한 재산은 상속재산에 다시 더해 세율을 적용합니다. 증여세를 신고하지 않았어도 해당합니다."
              value={form.hasPrior}
              onChange={(value) => update('hasPrior', value)}
            >
              <PriorGiftEditor
                idPrefix="prior"
                gifts={form.priorGifts}
                onChange={(gifts) => update('priorGifts', gifts)}
                partyLabel="받은 사람"
                partyOptions={[...HEIR_CLASSES]}
              />
              <details className="mt-5">
                <summary className="cursor-pointer text-xs sm:text-sm font-semibold text-[#142d54]">
                  증여세를 신고한 적이 있다면 (증여세 신고서가 있을 때만)
                </summary>
                <p className="mt-2 text-xs text-stone-600 leading-relaxed">
                  비워 두면 증여 때 낸 세액을 빼지 않고 계산합니다. 사전증여가 큰 경우에는 공제
                  한도에도 영향을 주므로 신고서의 금액을 넣어야 정확합니다.
                </p>
                <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <MoneyField
                    id="priorNetOfDeduction"
                    label="합산되는 증여재산의 증여세 과세표준 합계"
                    hint="증여재산가액에서 증여재산공제를 뺀 금액"
                    value={form.priorNetOfDeduction}
                    onChange={(value) => update('priorNetOfDeduction', value)}
                  />
                  <MoneyField
                    id="priorGiftTax"
                    label="그 증여 당시의 증여세 산출세액 합계"
                    value={form.priorGiftTax}
                    onChange={(value) => update('priorGiftTax', value)}
                  />
                  {spouse && (
                    <MoneyField
                      id="spouseGiftTaxBase"
                      label="그중 배우자 증여분의 증여세 과세표준"
                      hint="배우자 상속공제 한도에서 뺍니다."
                      value={form.spouseGiftTaxBase}
                      onChange={(value) => update('spouseGiftTaxBase', value)}
                    />
                  )}
                </div>
              </details>
            </YesNoCard>
          </fieldset>

          <fieldset>
            <legend className="text-sm font-semibold text-stone-900 mb-3">
              5. 사망 전 1~2년 사이의 인출·처분
            </legend>
            <YesNoCard
              id="hasPresumed"
              question="사망 전 2년 안에 큰돈을 인출하거나, 재산을 팔거나, 빚을 진 적이 있나요?"
              point="재산 종류별로 1년 안에 2억 원, 2년 안에 5억 원 이상이면 어디에 썼는지 밝혀야 합니다. 밝히지 못한 금액은 상속받은 것으로 추정합니다."
              value={form.hasPresumed}
              onChange={(value) => update('hasPresumed', value)}
            >
              <div className="space-y-4">
                {(Object.keys(PRESUMED_LABEL) as PresumedKey[]).map((key) => (
                  <div key={key} className="rounded-lg border border-stone-200 bg-white p-4">
                    <p className="text-sm font-semibold text-stone-900 mb-3">{PRESUMED_LABEL[key].label}</p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <MoneyField
                        id={`presumed-${key}-oneYear`}
                        label="1년 이내 금액"
                        value={form.presumed[key].oneYear}
                        onChange={(value) => updatePresumed(key, 'oneYear', value)}
                      />
                      <MoneyField
                        id={`presumed-${key}-twoYears`}
                        label="2년 이내 금액 (1년분 포함)"
                        value={form.presumed[key].twoYears}
                        onChange={(value) => updatePresumed(key, 'twoYears', value)}
                      />
                      <MoneyField
                        id={`presumed-${key}-unknown`}
                        label="그중 용도를 모르는 금액"
                        value={form.presumed[key].unknown}
                        onChange={(value) => updatePresumed(key, 'unknown', value)}
                      />
                    </div>
                    {PRESUMED_LABEL[key].hint && (
                      <p className="mt-2 text-xs text-stone-600">{PRESUMED_LABEL[key].hint}</p>
                    )}
                  </div>
                ))}
              </div>
            </YesNoCard>
          </fieldset>

          <fieldset>
            <legend className="text-sm font-semibold text-stone-900 mb-4">6. 채무·공과금·장례비용</legend>
            <div className="space-y-4">
              {(
                [
                  ['bankDebt', '금융회사 채무 (대출 등)', '금융재산 상속공제를 계산할 때 금융재산에서 뺍니다.'],
                  ['leaseDeposit', '임대보증금 채무', '세입자에게 돌려줄 보증금. 임대차계약서로 증명합니다.'],
                  ['otherDebt', '그 밖의 채무 (개인 간 채무 등)', '증빙이 꼭 필요합니다. 위 3번에 적은 금액은 빼고 적습니다.'],
                  ['publicCharges', '공과금', '상속개시일 현재 피상속인이 낼 의무가 있는 세금·공공요금. 위 3번에 적은 금액은 빼고 적습니다.'],
                ] as const
              ).map(([key, label, hint]) => (
                <div key={key} className="rounded-lg border border-stone-200 p-4">
                  <p className="text-sm font-semibold text-stone-900 mb-3">{label}</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <MoneyField
                      id={`${key}-amount`}
                      label="금액"
                      value={form[key].amount}
                      onChange={(value) => updatePair(key, 'amount', value)}
                    />
                    {spouse && (
                      <MoneyField
                        id={`${key}-spouse`}
                        label="그중 배우자가 승계하는 금액"
                        value={form[key].spouse}
                        onChange={(value) => updatePair(key, 'spouse', value)}
                      />
                    )}
                  </div>
                  <p className="mt-2 text-xs text-stone-600 leading-relaxed">{hint}</p>
                </div>
              ))}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <MoneyField
                  id="funeral"
                  label="장례비용 (봉안시설·자연장지 제외)"
                  hint="상속인이 냈어도 공제됩니다. 사망일부터 장례일까지 장례에 직접 쓴 비용. 500만 원 미만이면 500만 원, 1천만 원 초과면 1천만 원."
                  value={form.funeral}
                  onChange={(value) => update('funeral', value)}
                />
                <MoneyField
                  id="columbarium"
                  label="봉안시설·자연장지 사용 비용"
                  hint="500만 원까지 따로 공제됩니다."
                  value={form.columbarium}
                  onChange={(value) => update('columbarium', value)}
                />
              </div>
            </div>
          </fieldset>

          <fieldset>
            <legend className="text-sm font-semibold text-stone-900 mb-4">
              7. 그 밖의 공제와 세액 조정 (해당할 때만)
            </legend>
            <div className="space-y-3">
              <YesNoCard
                id="cohabitHouse"
                question="자녀가 피상속인과 10년 이상 한집에 살았고, 그 주택을 상속받나요? (동거주택 상속공제)"
                point="직계비속이 상속개시일 전 10년 이상 계속 동거하고, 그 기간 계속 1세대 1주택이며, 상속개시일 현재 무주택(또는 피상속인과 공동 보유)이어야 합니다. 6억 원까지 공제합니다. 배우자가 받는 부분은 대상이 아닙니다."
                value={form.cohabitHouse}
                onChange={(value) => update('cohabitHouse', value)}
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <MoneyField
                    id="cohabitHouseValue"
                    label="요건을 갖춘 상속인이 받는 주택가액"
                    hint="주택부수토지 포함"
                    value={form.cohabitHouseValue}
                    onChange={(value) => update('cohabitHouseValue', value)}
                  />
                  <MoneyField
                    id="cohabitHouseDebt"
                    label="그 주택에 담보된 피상속인 채무"
                    value={form.cohabitHouseDebt}
                    onChange={(value) => update('cohabitHouseDebt', value)}
                  />
                </div>
              </YesNoCard>
              <YesNoCard
                id="hasGrandchild"
                question="자녀를 건너뛰어 손자녀가 상속받나요? (세대생략 상속)"
                point="손자녀 등이 받는 재산 비율만큼 세액에 30%를 더합니다. 자녀가 먼저 사망해 손자녀가 대신 받는 대습상속은 해당하지 않습니다."
                value={form.hasGrandchild}
                onChange={(value) => update('hasGrandchild', value)}
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <MoneyField
                    id="grandchildAmount"
                    label="손자녀 등이 받는 재산가액"
                    value={form.grandchildAmount}
                    onChange={(value) => update('grandchildAmount', value)}
                  />
                </div>
                <div className="mt-3">
                  <YesNoCard
                    id="grandchildMinorLarge"
                    question="그 손자녀가 미성년자이고 받는 재산이 20억 원을 넘나요?"
                    point="예이면 할증률이 40%입니다."
                    value={form.grandchildMinorLarge}
                    onChange={(value) => update('grandchildMinorLarge', value)}
                  />
                </div>
              </YesNoCard>
              <YesNoCard
                id="hasReinherit"
                question="피상속인이 10년 안에 상속받은 재산을 다시 상속하나요? (단기 재상속)"
                point="전에 낸 상속세 중 다시 상속되는 재산에 해당하는 부분을 공제합니다. 1년 이내 100%, 해마다 10%p씩 줄어듭니다."
                value={form.hasReinherit}
                onChange={(value) => update('hasReinherit', value)}
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <DateField
                    id="previousDeathDate"
                    label="전 상속개시일"
                    value={form.previousDeathDate}
                    onChange={(value) => update('previousDeathDate', value)}
                  />
                  <MoneyField
                    id="previousTax"
                    label="전 상속세 산출세액"
                    value={form.previousTax}
                    onChange={(value) => update('previousTax', value)}
                  />
                  <MoneyField
                    id="previousReinheritedValue"
                    label="다시 상속되는 재산의 전 상속 당시 가액"
                    value={form.previousReinheritedValue}
                    onChange={(value) => update('previousReinheritedValue', value)}
                  />
                  <MoneyField
                    id="previousTotalValue"
                    label="전 상속재산가액"
                    value={form.previousTotalValue}
                    onChange={(value) => update('previousTotalValue', value)}
                  />
                </div>
              </YesNoCard>
            </div>
            <details className="mt-5">
              <summary className="cursor-pointer text-xs sm:text-sm font-semibold text-[#142d54]">
                유언으로 상속인이 아닌 사람에게 준 재산, 상속 포기
              </summary>
              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-5">
                <MoneyField
                  id="bequestToNonHeir"
                  label="상속인이 아닌 자가 유증·사인증여로 받는 재산가액"
                  hint="공제 적용 한도와 배우자공제 한도에서 뺍니다."
                  value={form.bequestToNonHeir}
                  onChange={(value) => update('bequestToNonHeir', value)}
                />
                <MoneyField
                  id="renounced"
                  label="상속 포기로 다음 순위 상속인이 받는 재산가액"
                  hint="공제 적용 한도에서 뺍니다."
                  value={form.renounced}
                  onChange={(value) => update('renounced', value)}
                />
              </div>
            </details>
          </fieldset>

          <ResetBar
            onReset={() => {
              setTouched(false);
              setForm(initialForm());
            }}
          />
        </section>

        <section aria-label="계산 결과" aria-live="polite" className="mt-8">
          <EmptyOrErrors touched={touched} errors={errors} />
          {touched && result && (
            <div className="bg-white border border-stone-200 rounded-xl shadow-sm overflow-hidden">
              <div className="bg-[#142d54] text-white px-6 sm:px-8 py-7">
                <p className="text-xs sm:text-sm text-stone-200">
                  {spouse ? '배우자 있음' : '배우자 없음'} · 자녀 {toNumber(form.children)}명 · 과세가액{' '}
                  {formatWon(result.taxableEstate)}
                </p>
                <p className="mt-3 text-sm text-stone-200">납부할 상속세</p>
                <p data-testid="total-tax" className="mt-1 text-3xl sm:text-4xl font-serif font-bold tabular-nums">
                  {formatWon(result.tax)}
                </p>
                <p className="mt-4 text-sm text-stone-100">
                  신고·납부기한 {formatKoreanDate(result.filingDeadline)}
                  {spouse && ` · 배우자 분할기한 ${formatKoreanDate(result.spouseDivisionDeadline)}`}
                </p>
              </div>
              <div className="px-6 sm:px-8 py-6 space-y-8">
                <NoteBox notes={notes} />
                <div>
                  <h2 className="text-base font-serif font-bold text-stone-900 mb-4">과세가액: 무엇이 더해지고 빠졌나</h2>
                  <RowList rows={estateRows(result)} />
                </div>
                {questionRows.length > 0 && (
                  <div>
                    <h2 className="text-base font-serif font-bold text-stone-900 mb-4">놓치기 쉬운 재산·채무의 반영 내역</h2>
                    <ReflectList rows={questionRows} />
                  </div>
                )}
                {result.priorRows.length > 0 && (
                  <div>
                    <h2 className="text-base font-serif font-bold text-stone-900 mb-4">생전에 준 것의 반영 내역</h2>
                    <ReflectList
                      rows={result.priorRows.map((row) =>
                        priorGiftReflectRow(
                          row.index,
                          row.gift,
                          row.value,
                          row.status,
                          row.gift.party === '상속인이 아닌 사람' ? 5 : 10,
                        ),
                      )}
                    />
                  </div>
                )}
                {presumedRows.length > 0 && (
                  <div>
                    <h2 className="text-base font-serif font-bold text-stone-900 mb-4">사망 전 인출·처분의 반영 내역</h2>
                    <ReflectList rows={presumedRows} />
                  </div>
                )}
                <div>
                  <h2 className="text-base font-serif font-bold text-stone-900 mb-4">상속공제: 무엇이 적용됐나</h2>
                  <ReflectList rows={deductionRows(result, input)} />
                </div>
                {financialRows.length > 0 && (
                  <details>
                    <summary className="cursor-pointer text-xs sm:text-sm font-semibold text-[#142d54]">
                      재산별 금융재산 상속공제 대상 여부
                    </summary>
                    <div className="mt-3">
                      <ReflectList rows={financialRows} />
                    </div>
                  </details>
                )}
                <div>
                  <h2 className="text-base font-serif font-bold text-stone-900 mb-4">세액 계산</h2>
                  <RowList rows={taxRows(result, form.filed)} />
                </div>
                {result.houseValue > 0 && (
                  <div className="rounded-md bg-[#eef2f6] px-4 py-4 text-xs sm:text-sm text-stone-800 leading-relaxed">
                    <p className="font-semibold text-stone-900">주택 평가액은 나중에 양도세의 취득가액이 됩니다.</p>
                    <p className="mt-1.5">
                      주택의 상속 당시 평가액 {formatWon(result.houseValue)}
                      {spouse && ` · 배우자 지분율 ${formatPercent(result.spouseHouseShare)}`}. 평가액을 1억 원
                      올리면 상속세가 약 {formatWon(result.taxPerHundredMillion)} 늘어납니다(공제액이 달라지지
                      않는다고 가정한 근삿값). 나중에 줄어드는 양도세와 비교해 보세요.
                    </p>
                    <a
                      href="/calculators/inherited-house-capital-gains-tax/"
                      className="mt-2 inline-block font-semibold text-[#142d54] underline underline-offset-2"
                    >
                      상속주택 양도세 계산기로 계산하기
                    </a>
                  </div>
                )}
              </div>
              <ConsultFooter
                title="상속세는 재산 평가와 공제 요건에 따라 크게 달라집니다."
                body="이 결과는 입력한 값과 아래 유의사항에 따른 참고용 계산이며, 세무 자문을 대신하지 않습니다."
              />
            </div>
          )}
        </section>

        <section className="mt-14 magazine-prose max-w-none">
          <h2>상속세 세율</h2>
          <div className="magazine-table-wrap">
            <table>
              <thead>
                <tr>
                  <th>과세표준</th>
                  <th>세율</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>1억 원 이하</td>
                  <td>10%</td>
                </tr>
                <tr>
                  <td>5억 원 이하</td>
                  <td>20%</td>
                </tr>
                <tr>
                  <td>10억 원 이하</td>
                  <td>30%</td>
                </tr>
                <tr>
                  <td>30억 원 이하</td>
                  <td>40%</td>
                </tr>
                <tr>
                  <td>30억 원 초과</td>
                  <td>50%</td>
                </tr>
              </tbody>
            </table>
          </div>
          <h2>유의사항</h2>
          <ul>
            <li>
              {GIFT_TAX_PARAMS.basisLabel}으로 계산했습니다. 피상속인이 거주자인 경우만 계산합니다.
            </li>
            <li>
              가업상속공제·영농상속공제, 공익법인 출연재산, 재해손실공제, 외국납부세액공제,
              감정평가수수료 공제, 연부연납·물납은 다루지 않습니다.
            </li>
            <li>
              재산 평가액은 입력한 금액을 그대로 씁니다. 부동산의 시가 산정과 비상장주식 평가는 따로
              해야 합니다.
            </li>
            <li>
              금융재산 상속공제 대상에서 현금·수표, 퇴직금, 임차보증금·대여금, 가상자산, 해외 재산은
              뺐습니다. 국내 증권사 계좌에 있는 해외주식은 대상에 넣었습니다.
            </li>
            <li>
              배우자가 실제 상속받은 금액은 배우자가 받는 재산에서 배우자가 승계한 공과금·채무를 뺀
              금액으로 계산했습니다.
            </li>
            <li>증여세액공제는 받은 사람별이 아니라 전체 합계 기준으로 한도를 계산했습니다.</li>
            <li>
              무이자·저리 대여, 부동산 무상 사용, 가족법인 대여는 입력한 기간을 연 단위(부동산은 5년
              단위)로 곱해 계산합니다.
            </li>
            <li>
              장례일 이후의 비용과 생전에 미리 마련한 묘지·봉안당은 장례비용으로 보기 어려우므로 따로
              검토해야 합니다.
            </li>
          </ul>
          <Designer />
        </section>
      </div>
    </div>
  );
}
