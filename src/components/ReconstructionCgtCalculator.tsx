import React, { useMemo, useState } from 'react';
import { Phone } from 'lucide-react';
import { CGT_PARAMS } from '../data/capitalGainsTaxParams';
import { CalculatorMeta } from '../data/calculators';
import { SITE_CONFIG } from '../data/siteConfig';
import {
  calculateCgt,
  CgtInput,
  CgtResult,
  Scenario,
  SettlementType,
  validateCgtInput,
} from '../lib/reconstructionCgt';
import EmailLink from './EmailLink';

type Member = 'original' | 'successor' | 'settlement';
type Asset = 'house' | 'right' | 'newHouse';

interface FormState {
  member: Member;
  /** 원조합원의 양도 대상 */
  asset: Asset;
  settlementType: SettlementType;
  exemption: boolean;
  reductionApplied: boolean;
  reductionRate: string;
  acquisitionDate: string;
  acquisitionPrice: string;
  acquisitionExpenses: string;
  residenceYears: string;
  dispositionDate: string;
  assessedValue: string;
  settlementAmount: string;
  newResidenceYears: string;
  newAcquisitionTax: string;
  rightPurchasePrice: string;
  rightPurchaseExpenses: string;
  completionDate: string;
  transferDate: string;
  transferPrice: string;
  transferExpenses: string;
}

type ValueFields = Omit<
  FormState,
  'member' | 'asset' | 'settlementType' | 'exemption' | 'reductionApplied' | 'reductionRate'
>;

const EMPTY_VALUES: ValueFields = {
  acquisitionDate: '',
  acquisitionPrice: '',
  acquisitionExpenses: '',
  residenceYears: '',
  dispositionDate: '',
  assessedValue: '',
  settlementAmount: '',
  newResidenceYears: '',
  newAcquisitionTax: '',
  rightPurchasePrice: '',
  rightPurchaseExpenses: '',
  completionDate: '',
  transferDate: '',
  transferPrice: '',
  transferExpenses: '',
};

const INITIAL_FORM: FormState = {
  member: 'original',
  asset: 'house',
  settlementType: 'paid',
  exemption: true,
  reductionApplied: false,
  reductionRate: String(CGT_PARAMS.settlementReduction.rates[0]),
  ...EMPTY_VALUES,
};

function scenarioOf(form: Pick<FormState, 'member' | 'asset'>): Scenario {
  if (form.member === 'successor') return 'successorNewHouse';
  if (form.member === 'settlement') return 'settlement';
  return form.asset;
}

/** 청산금 납부·수령을 고르는 계산인지 */
function hasSettlementChoice(scenario: Scenario): boolean {
  return scenario === 'right' || scenario === 'newHouse' || scenario === 'successorNewHouse';
}

/** 예시 값 (실제 사례가 아닌 설명용 숫자) */
const ORIGINAL_EXAMPLE: Partial<ValueFields> = {
  acquisitionDate: '2016-08-11',
  acquisitionPrice: '1200000000',
  acquisitionExpenses: '40000000',
  residenceYears: '10',
};

function exampleFor(scenario: Scenario, settlementType: SettlementType): Partial<ValueFields> {
  const received = settlementType === 'received';
  switch (scenario) {
    case 'house':
      return {
        ...ORIGINAL_EXAMPLE,
        transferDate: '2026-12-15',
        transferPrice: '3400000000',
        transferExpenses: '15000000',
      };
    case 'right':
      return {
        ...ORIGINAL_EXAMPLE,
        dispositionDate: '2027-01-10',
        assessedValue: '2500000000',
        settlementAmount: received ? '300000000' : '420000000',
        transferDate: '2027-06-30',
        transferPrice: received ? '2900000000' : '3400000000',
        transferExpenses: '15000000',
      };
    case 'newHouse':
      return {
        acquisitionDate: '2010-05-03',
        acquisitionPrice: '700000000',
        acquisitionExpenses: '40000000',
        residenceYears: '6',
        dispositionDate: '2019-05-20',
        assessedValue: '1500000000',
        settlementAmount: received ? '300000000' : '350000000',
        newResidenceYears: '3',
        newAcquisitionTax: received ? '9000000' : '12432000',
        transferDate: '2027-10-01',
        transferPrice: received ? '2600000000' : '3100000000',
        transferExpenses: '20000000',
      };
    case 'successorNewHouse':
      return {
        rightPurchasePrice: '2000000000',
        rightPurchaseExpenses: '90000000',
        assessedValue: received ? '1500000000' : '',
        settlementAmount: received ? '200000000' : '350000000',
        completionDate: '2023-06-30',
        newResidenceYears: '3',
        newAcquisitionTax: '12432000',
        transferDate: '2027-09-30',
        transferPrice: '3200000000',
        transferExpenses: '20000000',
      };
    default:
      return {
        ...ORIGINAL_EXAMPLE,
        assessedValue: '2500000000',
        settlementAmount: '300000000',
        transferDate: '2027-10-01',
        transferExpenses: '0',
      };
  }
}

const MEMBER_OPTIONS: { value: Member; title: string; desc: string }[] = [
  { value: 'original', title: '원조합원', desc: '관리처분인가 전에 종전주택을 취득' },
  { value: 'successor', title: '승계조합원', desc: '관리처분인가 후 입주권을 매수' },
  { value: 'settlement', title: '청산금', desc: '원조합원이 수령한 청산금의 양도세' },
];

const ASSET_OPTIONS: { value: Asset; title: string; desc: string }[] = [
  { value: 'house', title: '종전주택', desc: '관리처분인가 전' },
  { value: 'right', title: '조합원입주권', desc: '관리처분인가 후 · 준공 전' },
  { value: 'newHouse', title: '신축주택', desc: '준공 후' },
];

const SCENARIO_TITLES: Record<Scenario, string> = {
  house: '원조합원 · 종전주택 양도',
  right: '원조합원 · 조합원입주권 양도',
  newHouse: '원조합원 · 신축주택 양도',
  successorNewHouse: '승계조합원 · 신축주택 양도',
  settlement: '원조합원 · 수령한 청산금',
};

function scenarioHelp(scenario: Scenario, settlementType: SettlementType): string {
  const received = settlementType === 'received';
  switch (scenario) {
    case 'house':
      return '관리처분계획인가가 나기 전에 종전주택을 주택 상태로 파는 경우입니다.';
    case 'right':
      return received
        ? '관리처분계획인가 후 준공 전에 조합원입주권 상태로 파는 경우입니다. 수령한 청산금에 해당하는 양도차익은 제외하고 계산하며, 그 부분은 "청산금"에서 따로 계산합니다.'
        : '관리처분계획인가 후 준공 전에 조합원입주권 상태로 파는 경우입니다. 장기보유특별공제는 인가 전 양도차익에만 적용됩니다.';
    case 'newHouse':
      return received
        ? '청산금을 받고 준공된 신축주택을 파는 경우입니다. 수령한 청산금에 해당하는 양도차익은 제외하고 계산하며, 그 부분은 "청산금"에서 따로 계산합니다.'
        : '청산금을 납부하고 준공된 신축주택을 파는 경우입니다. 양도차익을 기존건물분과 청산금납부분으로 나누어 공제합니다.';
    case 'successorNewHouse':
      return '입주권을 매수한 승계조합원이 준공된 신축주택을 파는 경우입니다. 보유기간과 거주기간은 모두 준공일부터 계산합니다.';
    default:
      return '원조합원이 조합에서 청산금을 받은 경우, 그 청산금에 대한 양도소득세입니다. 양도일은 소유권이전고시일의 다음 날이며, 고가주택 여부는 권리가액으로 판정합니다.';
  }
}

function toNumber(value: string): number {
  const cleaned = value.replace(/[^0-9.]/g, '');
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : 0;
}

function formatWon(value: number): string {
  return `${Math.round(value).toLocaleString('ko-KR')}원`;
}

function formatPercent(value: number): string {
  return `${(Math.round(value * 10000) / 100).toLocaleString('ko-KR')}%`;
}

/** 1234500000 → "12억 3,450만 원" */
function formatKoreanAmount(value: number): string {
  if (!value) return '';
  const eok = Math.floor(value / 100_000_000);
  const man = Math.floor((value % 100_000_000) / 10_000);
  const rest = Math.floor(value % 10_000);
  const parts: string[] = [];
  if (eok) parts.push(`${eok.toLocaleString('ko-KR')}억`);
  if (man) parts.push(`${man.toLocaleString('ko-KR')}만`);
  if (rest) parts.push(rest.toLocaleString('ko-KR'));
  return `${parts.join(' ')} 원`;
}

const inputClass =
  'w-full rounded-md border border-stone-300 bg-white px-3 py-2.5 text-sm text-stone-900 tabular-nums placeholder:text-stone-400 focus:border-[#142d54] focus:outline-none focus:ring-1 focus:ring-[#142d54]';

const choiceClass = (selected: boolean) =>
  `cursor-pointer rounded-lg border px-4 py-3 transition-colors ${
    selected
      ? 'border-[#142d54] bg-[#142d54] text-white'
      : 'border-stone-300 bg-white text-stone-800 hover:border-stone-400'
  }`;

interface ChoiceOption<T> {
  value: T;
  title: string;
  desc?: string;
}

interface ChoiceGroupProps<T> {
  name: string;
  options: ChoiceOption<T>[];
  value: T;
  onChange: (value: T) => void;
  columns: 2 | 3;
}

function ChoiceGroup<T extends string | boolean>({
  name,
  options,
  value,
  onChange,
  columns,
}: ChoiceGroupProps<T>) {
  return (
    <div className={`grid grid-cols-1 gap-2 ${columns === 3 ? 'sm:grid-cols-3' : 'sm:grid-cols-2'}`}>
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <label key={String(option.value)} className={choiceClass(selected)}>
            <input
              type="radio"
              name={name}
              checked={selected}
              onChange={() => onChange(option.value)}
              className="sr-only"
            />
            <span className="block text-sm font-semibold">{option.title}</span>
            {option.desc && (
              <span className={`block text-xs mt-0.5 ${selected ? 'text-stone-200' : 'text-stone-500'}`}>
                {option.desc}
              </span>
            )}
          </label>
        );
      })}
    </div>
  );
}

interface FieldProps {
  id: string;
  label: string;
  hint?: string;
  children: React.ReactNode;
}

function Field({ id, label, hint, children }: FieldProps) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-semibold text-stone-900 mb-1.5">
        {label}
      </label>
      {children}
      {hint && <p className="mt-1.5 text-xs text-stone-500 leading-relaxed">{hint}</p>}
    </div>
  );
}

interface InputFieldProps {
  id: string;
  label: string;
  hint?: string;
  value: string;
  onChange: (value: string) => void;
}

function MoneyField({ id, label, hint, value, onChange }: InputFieldProps) {
  const numeric = toNumber(value);
  const display = value === '' ? '' : numeric.toLocaleString('ko-KR');
  const korean = formatKoreanAmount(numeric);
  return (
    <Field id={id} label={label} hint={hint}>
      <div className="relative">
        <input
          id={id}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          placeholder="0"
          value={display}
          onChange={(event) => onChange(event.target.value.replace(/[^0-9]/g, ''))}
          className={`${inputClass} pr-9 text-right`}
        />
        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-stone-500">
          원
        </span>
      </div>
      {korean && <p className="mt-1 text-xs text-[#142d54] text-right tabular-nums">{korean}</p>}
    </Field>
  );
}

function YearsField({ id, label, hint, value, onChange }: InputFieldProps) {
  return (
    <Field id={id} label={label} hint={hint}>
      <div className="relative">
        <input
          id={id}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          placeholder="0"
          value={value}
          onChange={(event) => onChange(event.target.value.replace(/[^0-9.]/g, ''))}
          className={`${inputClass} pr-9 text-right`}
        />
        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-stone-500">
          년
        </span>
      </div>
    </Field>
  );
}

function DateField({
  id,
  label,
  hint,
  value,
  onChange,
  max,
}: InputFieldProps & { max?: string }) {
  return (
    <Field id={id} label={label} hint={hint}>
      <input
        id={id}
        type="date"
        max={max}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={inputClass}
      />
    </Field>
  );
}

interface ResultRow {
  label: string;
  value: string;
  note?: string;
  strong?: boolean;
}

function buildRows(result: CgtResult): ResultRow[] {
  const rows: ResultRow[] = [];
  const { scenario } = result;
  const received = result.settlementType === 'received';

  if (result.preDispositionGain !== undefined && result.postDispositionGain !== undefined) {
    rows.push({
      label: '관리처분인가 전 양도차익',
      value: formatWon(result.preDispositionGain),
      note: received
        ? '(권리가액 − 취득가액 − 취득 필요경비) × (권리가액 − 수령 청산금) ÷ 권리가액'
        : '권리가액 − 취득가액 − 취득 필요경비',
    });
    const settlementTerm = received ? '권리가액 − 수령 청산금' : '권리가액 + 납부 청산금';
    rows.push({
      label: '관리처분인가 후 양도차익',
      value: formatWon(result.postDispositionGain),
      note:
        scenario === 'newHouse'
          ? `양도가액 − (${settlementTerm}) − 양도 필요경비 − 원시취득세 등`
          : `양도가액 − (${settlementTerm}) − 양도 필요경비`,
    });
  }

  if (result.successorCost !== undefined) {
    if (result.successorCostReduction) {
      rows.push({
        label: '청산금 수령분에 대응하는 취득가액',
        value: `− ${formatWon(result.successorCostReduction)}`,
        note: '(매수가액 + 취득 필요경비) × 수령 청산금 ÷ 승계한 권리가액',
      });
    }
    rows.push({
      label: '신축주택 취득가액 · 필요경비',
      value: formatWon(result.successorCost),
      note: received
        ? '매수가액 + 취득 필요경비 − 수령분 대응 취득가액 + 원시취득세 등'
        : '매수가액 + 취득 필요경비 + 납부 청산금 + 원시취득세 등',
    });
  }

  if (result.settlementRatio !== undefined) {
    rows.push({
      label: '청산금 비율',
      value: formatPercent(result.settlementRatio),
      note: '수령한 청산금 ÷ 권리가액',
    });
  }

  let gainNote = '인가 전 + 인가 후';
  if (scenario === 'house') gainNote = '양도가액 − 취득가액 − 필요경비';
  if (scenario === 'successorNewHouse') gainNote = '양도가액 − 취득가액·필요경비 − 양도 필요경비';
  if (scenario === 'settlement') {
    gainNote = '(권리가액 − 취득가액 − 취득 필요경비) × 청산금 비율 − 양도 필요경비';
  }
  rows.push({
    label: scenario === 'settlement' ? '청산금 양도차익' : '전체 양도차익',
    value: formatWon(result.totalGain),
    note: gainNote,
    strong: true,
  });

  const basisName = scenario === 'settlement' ? '권리가액' : '양도가액';
  let taxableNote = '비과세 미적용 — 양도차익 전액 과세';
  if (result.exemption) {
    taxableNote = result.fullyExempt
      ? `${basisName} 12억 원 이하 — 전액 비과세`
      : `${basisName} 12억 원 초과분만 과세 (과세비율 ${formatPercent(result.taxableRatio)})`;
  }
  rows.push({
    label: '과세대상 양도차익',
    value: formatWon(result.taxableGain),
    note: taxableNote,
  });

  for (const part of result.deductionParts) {
    const prefix = result.deductionParts.length > 1 ? `${part.label} ` : '';
    let note: string;
    if (part.table === '표2') {
      note = `표2 · 보유 ${part.holdingYears}년 ${formatPercent(part.holdingRate)} + 거주 ${part.residenceYears}년 ${formatPercent(part.residenceRate)}`;
    } else if (part.table === '표1') {
      note = `표1 · 보유 ${part.holdingYears}년 × 연 2% (최대 30%)`;
    } else {
      note = `보유 ${part.holdingYears}년 — 3년 미만으로 공제 없음`;
    }
    if (scenario === 'right') note += ' · 보유기간은 취득일~관리처분인가일';
    if (scenario === 'successorNewHouse') note += ' · 준공일부터 계산';
    rows.push({ label: `${prefix}장기보유특별공제율`, value: formatPercent(part.totalRate), note });
  }

  rows.push({
    label: '장기보유특별공제액',
    value: `− ${formatWon(result.longTermDeduction)}`,
    note: result.exemption && !result.fullyExempt ? '과세비율 반영 후 금액' : undefined,
  });
  rows.push({ label: '양도소득금액', value: formatWon(result.income), strong: true });
  rows.push({
    label: '기본공제',
    value: `− ${formatWon(result.basicDeduction)}`,
    note: result.expandedBasicDeductionApplied
      ? `10년 이상 거주 · ${basisName} 30억 원 이하 1세대 1주택 확대 공제 (2026년 세제개편안 기준)`
      : undefined,
  });
  rows.push({ label: '과세표준', value: formatWon(result.taxBase), strong: true });

  const shortTermApplies =
    !result.fullyExempt && result.shortTermRate > 0 && result.shortTermTax >= result.basicRateTax;
  if (shortTermApplies) {
    rows.push({
      label: '세율',
      value: formatPercent(result.shortTermRate),
      note: `보유 ${result.shortTermHoldingYears}년 — 단기 보유 세율 (${
        result.shortTermRate === CGT_PARAMS.shortTermRates.underOneYear ? '1년 미만' : '2년 미만'
      })`,
    });
  } else {
    rows.push({
      label: '세율',
      value: formatPercent(result.taxRate),
      note: `누진공제 ${formatWon(result.progressiveDeduction)}`,
    });
  }

  if (result.reductionApplied) {
    rows.push({ label: '산출세액 (감면 전)', value: formatWon(result.incomeTax) });
    rows.push({
      label: '세액감면',
      value: `− ${formatWon(result.taxReduction)}`,
      note:
        result.reductionBeforeCap > result.taxReduction
          ? `산출세액 × ${formatPercent(result.reductionRate)} = ${formatWon(result.reductionBeforeCap)} → 한도 2억 원 적용`
          : `산출세액 × ${formatPercent(result.reductionRate)} (한도 2억 원)`,
    });
    rows.push({
      label: '양도소득세 (감면 후)',
      value: formatWon(result.incomeTaxAfterReduction),
      strong: true,
    });
    rows.push({
      label: '농어촌특별세',
      value: formatWon(result.ruralSpecialTax),
      note: '감면세액의 20%',
    });
    rows.push({
      label: '지방소득세',
      value: formatWon(result.localTax),
      note: '감면 후 양도소득세의 10%',
    });
  } else {
    rows.push({ label: '양도소득세', value: formatWon(result.incomeTax) });
    rows.push({ label: '지방소득세', value: formatWon(result.localTax), note: '양도소득세의 10%' });
  }

  return rows;
}

interface Props {
  calculator: CalculatorMeta;
}

export default function ReconstructionCgtCalculator({ calculator }: Props) {
  const [form, setForm] = useState<FormState>(INITIAL_FORM);
  const [touched, setTouched] = useState(false);

  const update = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setTouched(true);
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const scenario = scenarioOf(form);
  const isOriginal = form.member === 'original';
  const isSuccessor = scenario === 'successorNewHouse';
  const isSettlement = scenario === 'settlement';
  const showSettlementChoice = hasSettlementChoice(scenario);
  const received = showSettlementChoice && form.settlementType === 'received';
  const needsDisposition = scenario === 'right' || scenario === 'newHouse';
  const hasNewHouse = scenario === 'newHouse' || isSuccessor;

  const input: CgtInput = useMemo(
    () => ({
      scenario,
      exemption: form.exemption,
      transferDate: form.transferDate,
      transferPrice: toNumber(form.transferPrice),
      transferExpenses: toNumber(form.transferExpenses),
      acquisitionDate: form.acquisitionDate,
      acquisitionPrice: toNumber(form.acquisitionPrice),
      acquisitionExpenses: toNumber(form.acquisitionExpenses),
      residenceYears: toNumber(form.residenceYears),
      dispositionDate: form.dispositionDate,
      assessedValue: toNumber(form.assessedValue),
      settlementType: hasSettlementChoice(scenario) ? form.settlementType : undefined,
      settlementAmount: toNumber(form.settlementAmount),
      newResidenceYears: toNumber(form.newResidenceYears),
      newAcquisitionTax: toNumber(form.newAcquisitionTax),
      rightPurchasePrice: toNumber(form.rightPurchasePrice),
      rightPurchaseExpenses: toNumber(form.rightPurchaseExpenses),
      completionDate: form.completionDate,
      reductionApplied: scenario === 'settlement' && form.reductionApplied,
      reductionRate: toNumber(form.reductionRate),
    }),
    [form, scenario],
  );

  const validation = useMemo(() => validateCgtInput(input), [input]);
  const result = useMemo(
    () =>
      validation.errors.length === 0 && !validation.outOfScope ? calculateCgt(input) : null,
    [input, validation],
  );
  const rows = result ? buildRows(result) : [];

  const fillExample = () => {
    setTouched(true);
    setForm((prev) => ({
      ...prev,
      ...EMPTY_VALUES,
      ...exampleFor(scenarioOf(prev), prev.settlementType),
    }));
  };

  const reset = () => {
    setTouched(false);
    setForm((prev) => ({ ...prev, ...EMPTY_VALUES }));
  };

  // 번호는 화면에 보이는 단계 순서대로 매깁니다.
  let step = 0;
  const nextStep = () => {
    step += 1;
    return step;
  };

  const resultHeading = result
    ? [
        SCENARIO_TITLES[result.scenario],
        result.settlementType
          ? `청산금 ${result.settlementType === 'received' ? '수령' : '납부'}`
          : null,
        `1세대 1주택 비과세 ${result.exemption ? '적용' : '미적용'}`,
        result.scenario === 'settlement'
          ? `세액감면 ${result.reductionApplied ? formatPercent(result.reductionRate) : '미적용'}`
          : null,
      ]
        .filter(Boolean)
        .join(' · ')
    : '';

  return (
    <div className="bg-stone-50 py-14 sm:py-20">
      <div className="max-w-4xl mx-auto px-6 sm:px-8">
        <header className="mb-10">
          <nav aria-label="현재 위치" className="text-xs text-stone-500 mb-4 flex items-center gap-2">
            <a href="/" className="hover:text-stone-900 transition-colors">
              홈
            </a>
            <span aria-hidden="true">/</span>
            <a href="/calculators/" className="hover:text-stone-900 transition-colors">
              세금 계산기
            </a>
            <span aria-hidden="true">/</span>
            <span className="text-stone-800 font-medium">{calculator.shortTitle}</span>
          </nav>
          <h1 className="text-3xl sm:text-4xl font-serif font-bold text-stone-900 tracking-tight">
            {calculator.title}
          </h1>
          <div className="h-0.5 w-10 bg-stone-800 mt-4" />
          <p className="mt-4 text-sm sm:text-base text-stone-700 leading-relaxed max-w-2xl">
            재건축·재개발 조합원이 종전주택, 조합원입주권, 준공 후 신축주택을 양도하거나 청산금을
            수령할 때의 양도소득세를 단계별 계산 과정과 함께 확인할 수 있습니다.
          </p>
          <p className="mt-3 inline-block rounded-md bg-[#eef2f6] px-3 py-1.5 text-xs font-semibold text-[#142d54]">
            {CGT_PARAMS.basisLabel}
          </p>
        </header>

        {/* 입력 */}
        <section
          aria-label="계산 조건 입력"
          className="bg-white border border-stone-200 rounded-xl p-6 sm:p-8 shadow-sm space-y-8"
        >
          <fieldset>
            <legend className="text-sm font-semibold text-stone-900 mb-3">
              {nextStep()}. 어떤 경우인가요?
            </legend>
            <ChoiceGroup
              name="member"
              columns={3}
              options={MEMBER_OPTIONS}
              value={form.member}
              onChange={(value) => update('member', value)}
            />

            {isOriginal && (
              <div className="mt-4">
                <p className="text-xs font-semibold text-stone-600 mb-2">무엇을 양도하나요?</p>
                <ChoiceGroup
                  name="asset"
                  columns={3}
                  options={ASSET_OPTIONS}
                  value={form.asset}
                  onChange={(value) => update('asset', value)}
                />
              </div>
            )}

            {isSuccessor && (
              <p className="mt-4 rounded-md bg-stone-100 px-3 py-2 text-xs sm:text-sm text-stone-700">
                승계조합원은 <strong>준공 후 신축주택 양도</strong>를 계산합니다. 준공 전 입주권
                상태의 양도는 아직 지원하지 않습니다.
              </p>
            )}

            {showSettlementChoice && (
              <div className="mt-4">
                <p className="text-xs font-semibold text-stone-600 mb-2">청산금은 어떻게 되나요?</p>
                <ChoiceGroup
                  name="settlementType"
                  columns={2}
                  options={[
                    { value: 'paid' as SettlementType, title: '청산금 납부', desc: '분담금을 조합에 납부' },
                    { value: 'received' as SettlementType, title: '청산금 수령', desc: '조합에서 청산금을 받음' },
                  ]}
                  value={form.settlementType}
                  onChange={(value) => update('settlementType', value)}
                />
              </div>
            )}

            <p className="mt-3 text-xs sm:text-sm text-stone-600 leading-relaxed">
              {scenarioHelp(scenario, form.settlementType)}
            </p>
          </fieldset>

          <fieldset>
            <legend className="text-sm font-semibold text-stone-900 mb-3">
              {nextStep()}. 1세대 1주택 비과세를 적용하나요?
            </legend>
            <ChoiceGroup
              name="exemption"
              columns={2}
              options={[
                {
                  value: true,
                  title: '적용',
                  desc: `${isSettlement ? '권리가액' : '양도가액'} 12억 원 초과분만 과세, 보유·거주 공제(표2)`,
                },
                { value: false, title: '미적용', desc: '양도차익 전액 과세, 보유기간 공제(표1)' },
              ]}
              value={form.exemption}
              onChange={(value) => update('exemption', value)}
            />
            <p className="mt-3 text-xs sm:text-sm text-stone-600 leading-relaxed">
              비과세 요건 충족 여부는 세대 구성, 다른 주택 보유 여부, 보유·거주기간 등에 따라
              달라집니다. 이 계산기는 요건을 판정하지 않으므로 직접 선택해 주세요. 판단이 어려우면
              상담을 통해 먼저 확인하시기 바랍니다.
            </p>
          </fieldset>

          {isSettlement && (
            <fieldset>
              <legend className="text-sm font-semibold text-stone-900 mb-3">
                {nextStep()}. 세액감면을 적용하나요?
              </legend>
              <ChoiceGroup
                name="reductionApplied"
                columns={2}
                options={[
                  { value: true, title: '적용 (Y)', desc: '선택한 감면율로 감면, 한도 2억 원' },
                  { value: false, title: '미적용 (N)', desc: '감면 없이 계산' },
                ]}
                value={form.reductionApplied}
                onChange={(value) => update('reductionApplied', value)}
              />
              {form.reductionApplied && (
                <div className="mt-4 max-w-xs">
                  <Field id="reductionRate" label="감면율">
                    <select
                      id="reductionRate"
                      value={form.reductionRate}
                      onChange={(event) => update('reductionRate', event.target.value)}
                      className={inputClass}
                    >
                      {CGT_PARAMS.settlementReduction.rates.map((rate) => (
                        <option key={rate} value={String(rate)}>
                          {formatPercent(rate)}
                        </option>
                      ))}
                    </select>
                  </Field>
                </div>
              )}
              <p className="mt-3 text-xs sm:text-sm text-stone-600 leading-relaxed">
                감면 대상인지와 감면율은 취득 시기, 보상 방식 등에 따라 달라집니다. 이 계산기는
                요건을 판정하지 않으므로 직접 선택해 주세요. 감면을 적용하면 감면세액의 20%가
                농어촌특별세로 더해집니다.
              </p>
            </fieldset>
          )}

          {!isSuccessor && (
            <fieldset>
              <legend className="text-sm font-semibold text-stone-900 mb-4">
                {nextStep()}. 종전주택 취득
              </legend>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-5">
                <DateField
                  id="acquisitionDate"
                  label="취득일 (잔금일)"
                  value={form.acquisitionDate}
                  onChange={(value) => update('acquisitionDate', value)}
                />
                <MoneyField
                  id="acquisitionPrice"
                  label="취득가액"
                  value={form.acquisitionPrice}
                  onChange={(value) => update('acquisitionPrice', value)}
                />
                <MoneyField
                  id="acquisitionExpenses"
                  label="취득 관련 필요경비"
                  hint="취득세, 중개보수, 자본적 지출 등 증빙이 있는 금액"
                  value={form.acquisitionExpenses}
                  onChange={(value) => update('acquisitionExpenses', value)}
                />
                <YearsField
                  id="residenceYears"
                  label="종전주택 거주기간"
                  hint="주민등록 기준 실제 거주한 기간. 소수 입력 가능 (예: 8.5)"
                  value={form.residenceYears}
                  onChange={(value) => update('residenceYears', value)}
                />
              </div>
            </fieldset>
          )}

          {isSuccessor && (
            <fieldset>
              <legend className="text-sm font-semibold text-stone-900 mb-4">
                {nextStep()}. 입주권 취득과 신축주택
              </legend>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-5">
                <MoneyField
                  id="rightPurchasePrice"
                  label="입주권 매수가액"
                  hint="프리미엄 포함. 전 소유자가 낸 분담금도 여기에 포함"
                  value={form.rightPurchasePrice}
                  onChange={(value) => update('rightPurchasePrice', value)}
                />
                <MoneyField
                  id="rightPurchaseExpenses"
                  label="입주권 취득 필요경비"
                  hint="취득세, 중개보수 등"
                  value={form.rightPurchaseExpenses}
                  onChange={(value) => update('rightPurchaseExpenses', value)}
                />
                <MoneyField
                  id="settlementAmount"
                  label={received ? '본인이 수령한 청산금' : '본인이 납부한 청산금'}
                  hint="승계 후 본인이 직접 납부하거나 수령한 금액. 없으면 0"
                  value={form.settlementAmount}
                  onChange={(value) => update('settlementAmount', value)}
                />
                {received && (
                  <MoneyField
                    id="assessedValue"
                    label="승계한 권리가액"
                    hint="청산금 수령분에 대응하는 취득가액을 나누는 데 씁니다."
                    value={form.assessedValue}
                    onChange={(value) => update('assessedValue', value)}
                  />
                )}
                <DateField
                  id="completionDate"
                  label="준공일 (신축주택 취득일)"
                  hint="사용승인일, 임시사용승인일, 실제 입주일 중 빠른 날. 보유기간의 시작일"
                  value={form.completionDate}
                  onChange={(value) => update('completionDate', value)}
                />
                <YearsField
                  id="newResidenceYears"
                  label="신축주택 거주기간"
                  hint="준공 후 실제 거주한 기간만 입력"
                  value={form.newResidenceYears}
                  onChange={(value) => update('newResidenceYears', value)}
                />
                <MoneyField
                  id="newAcquisitionTax"
                  label="신축주택 원시취득세 등"
                  hint="준공 시 납부한 취득세 등 필요경비"
                  value={form.newAcquisitionTax}
                  onChange={(value) => update('newAcquisitionTax', value)}
                />
              </div>
            </fieldset>
          )}

          {(needsDisposition || isSettlement) && (
            <fieldset>
              <legend className="text-sm font-semibold text-stone-900 mb-4">
                {nextStep()}. 정비사업 내용
              </legend>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-5">
                {needsDisposition && (
                  <DateField
                    id="dispositionDate"
                    label="관리처분계획인가일"
                    value={form.dispositionDate}
                    onChange={(value) => update('dispositionDate', value)}
                  />
                )}
                <MoneyField
                  id="assessedValue"
                  label="종전자산 평가액 (권리가액)"
                  hint="관리처분계획상 가격"
                  value={form.assessedValue}
                  onChange={(value) => update('assessedValue', value)}
                />
                <MoneyField
                  id="settlementAmount"
                  label={
                    isSettlement || received ? '수령한 청산금' : '납부한 청산금 (분담금)'
                  }
                  hint={
                    isSettlement || received
                      ? '조합에서 실제로 받은 금액'
                      : '양도인이 실제로 납부한 금액. 양수인이 승계하는 잔여 분담금은 제외'
                  }
                  value={form.settlementAmount}
                  onChange={(value) => update('settlementAmount', value)}
                />
                {scenario === 'newHouse' && (
                  <>
                    <YearsField
                      id="newResidenceYears"
                      label="신축주택 입주 후 거주기간"
                      hint="준공 후 신축주택에 실제 거주한 기간"
                      value={form.newResidenceYears}
                      onChange={(value) => update('newResidenceYears', value)}
                    />
                    <MoneyField
                      id="newAcquisitionTax"
                      label="신축주택 원시취득세 등"
                      hint="준공 시 납부한 취득세 등 필요경비"
                      value={form.newAcquisitionTax}
                      onChange={(value) => update('newAcquisitionTax', value)}
                    />
                  </>
                )}
              </div>
            </fieldset>
          )}

          <fieldset>
            <legend className="text-sm font-semibold text-stone-900 mb-4">
              {nextStep()}. {isSettlement ? '청산금 양도' : '양도'}
            </legend>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-5">
              <DateField
                id="transferDate"
                label={isSettlement ? '청산금 양도일' : '양도일 (잔금일)'}
                hint={
                  isSettlement
                    ? '소유권이전고시일의 다음 날. 나누어 받아도 이 날이 양도일입니다. 2027년 12월 31일까지 계산됩니다.'
                    : '2027년 12월 31일까지 계산됩니다.'
                }
                max={CGT_PARAMS.lastSupportedTransferDate}
                value={form.transferDate}
                onChange={(value) => update('transferDate', value)}
              />
              {!isSettlement && (
                <MoneyField
                  id="transferPrice"
                  label="양도가액"
                  hint="양도인이 실제로 받는 금액"
                  value={form.transferPrice}
                  onChange={(value) => update('transferPrice', value)}
                />
              )}
              <MoneyField
                id="transferExpenses"
                label="양도 관련 필요경비"
                hint={isSettlement ? '없으면 0' : '중개보수 등'}
                value={form.transferExpenses}
                onChange={(value) => update('transferExpenses', value)}
              />
            </div>
          </fieldset>

          <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-stone-200">
            <button
              type="button"
              onClick={fillExample}
              className="mt-5 inline-flex items-center px-4 py-2 border border-stone-300 text-stone-800 text-xs sm:text-sm font-semibold rounded-lg hover:bg-stone-100 transition-colors"
            >
              예시 값으로 채우기
            </button>
            <button
              type="button"
              onClick={reset}
              className="mt-5 inline-flex items-center px-4 py-2 text-stone-600 text-xs sm:text-sm font-medium rounded-lg hover:bg-stone-100 transition-colors"
            >
              입력 지우기
            </button>
            <p className="mt-5 text-xs text-stone-500">
              입력한 값은 이 화면에서만 계산되며 저장되거나 전송되지 않습니다.
            </p>
          </div>
        </section>

        {/* 결과 */}
        <section aria-label="계산 결과" aria-live="polite" className="mt-8">
          {!touched && (
            <div className="bg-white border border-dashed border-stone-300 rounded-xl p-8 text-center text-sm text-stone-600">
              값을 입력하면 계산 결과가 여기에 표시됩니다.
            </div>
          )}

          {touched && validation.errors.length > 0 && (
            <div className="bg-white border border-stone-200 rounded-xl p-6 sm:p-8">
              <p className="text-sm font-semibold text-stone-900 mb-3">
                아래 항목을 확인하면 결과가 표시됩니다.
              </p>
              <ul className="list-disc pl-5 space-y-1.5 text-sm text-stone-700">
                {validation.errors.map((message) => (
                  <li key={message}>{message}</li>
                ))}
              </ul>
            </div>
          )}

          {touched && validation.outOfScope && (
            <div className="bg-[#fef8e7] border-l-4 border-[#b45309] rounded-md p-6">
              <p className="text-sm font-semibold text-[#92400e] mb-2">계산 범위를 벗어난 양도일입니다</p>
              <p className="text-sm text-stone-800 leading-relaxed">{validation.outOfScope}</p>
            </div>
          )}

          {touched && result && (
            <div className="bg-white border border-stone-200 rounded-xl shadow-sm overflow-hidden">
              <div className="bg-[#142d54] text-white px-6 sm:px-8 py-7">
                <p className="text-xs sm:text-sm text-stone-200">{resultHeading}</p>
                <p className="mt-3 text-sm text-stone-200">
                  총 부담세액 (지방소득세{result.reductionApplied ? '·농어촌특별세' : ''} 포함)
                </p>
                <p
                  data-testid="total-tax"
                  className="mt-1 text-3xl sm:text-4xl font-serif font-bold tabular-nums"
                >
                  {formatWon(result.totalTax)}
                </p>
                <p className="mt-4 text-sm text-stone-100 tabular-nums">
                  세후 순현금 {formatWon(result.netCash)}
                </p>
                {result.fullyExempt && (
                  <p className="mt-3 text-sm text-stone-100">
                    {isSettlement ? '권리가액' : '양도가액'}이 12억 원 이하이므로 전액 비과세로
                    계산했습니다.
                  </p>
                )}
              </div>

              {result.warnings.length > 0 && (
                <div className="px-6 sm:px-8 py-4 bg-[#fef8e7] border-b border-[#f1dfb5]">
                  <p className="text-sm font-semibold text-[#92400e] mb-1.5">확인이 필요합니다</p>
                  <ul className="list-disc pl-5 space-y-1 text-sm text-stone-800">
                    {result.warnings.map((message) => (
                      <li key={message}>{message}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="px-6 sm:px-8 py-6">
                <h2 className="text-base font-serif font-bold text-stone-900 mb-4">계산 과정</h2>
                <dl className="divide-y divide-stone-200 border-t border-b border-stone-200">
                  {rows.map((row) => (
                    <div
                      key={row.label}
                      className="py-3 flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1 sm:gap-6"
                    >
                      <dt className="text-sm text-stone-700">
                        <span className={row.strong ? 'font-semibold text-stone-900' : ''}>
                          {row.label}
                        </span>
                        {row.note && (
                          <span className="block text-xs text-stone-500 mt-0.5">{row.note}</span>
                        )}
                      </dt>
                      <dd
                        className={`text-sm tabular-nums whitespace-nowrap sm:text-right ${
                          row.strong ? 'font-semibold text-stone-900' : 'text-stone-800'
                        }`}
                      >
                        {row.value}
                      </dd>
                    </div>
                  ))}
                  <div className="py-3 flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1 sm:gap-6">
                    <dt className="text-sm font-bold text-[#142d54]">총 부담세액</dt>
                    <dd className="text-base font-bold text-[#142d54] tabular-nums whitespace-nowrap sm:text-right">
                      {formatWon(result.totalTax)}
                    </dd>
                  </div>
                </dl>

                {isSettlement && (
                  <p className="mt-4 rounded-md bg-[#eef2f6] px-4 py-3 text-xs sm:text-sm text-stone-800 leading-relaxed">
                    <strong>감면세액은 달라질 수 있습니다.</strong> 감면 대상 여부, 감면율, 한도는
                    취득 시기와 보상 방식, 같은 해의 다른 감면 내역 등에 따라 달라지므로 신고 전에
                    상담을 받아 보시기 바랍니다.
                  </p>
                )}

                {received && !isSuccessor && (
                  <p className="mt-4 text-xs sm:text-sm text-stone-600 leading-relaxed">
                    수령한 청산금 자체에 대한 양도소득세는 이 결과에 포함되어 있지 않습니다. 위
                    1번에서 "청산금"을 선택해 따로 계산해 주세요.
                  </p>
                )}

                {!result.exemption && (
                  <p className="mt-4 text-xs sm:text-sm text-stone-600 leading-relaxed">
                    비과세 미적용 계산은 일반 장기보유특별공제(표1)를 적용한 결과입니다. 다주택자
                    중과세율과 장기보유특별공제 배제에 해당하는 경우는 반영하지 않았으므로 해당될
                    수 있으면 상담을 통해 확인해 주세요.
                  </p>
                )}
              </div>

              <div className="px-6 sm:px-8 py-6 bg-stone-50 border-t border-stone-200">
                <p className="text-sm font-semibold text-stone-900">
                  실제 신고 세액은 개별 사정에 따라 달라질 수 있습니다.
                </p>
                <p className="mt-1.5 text-xs sm:text-sm text-stone-600 leading-relaxed">
                  이 결과는 입력한 값과 아래 전제에 따른 참고용 계산이며, 세무 자문이나 신고를
                  대신하지 않습니다. 매도 전에 사실관계를 기준으로 검토받으시기 바랍니다.
                </p>
                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <a
                    href={SITE_CONFIG.phoneHref}
                    className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#142d54] text-white text-xs sm:text-sm font-semibold rounded-lg hover:bg-[#1f3f70] transition-colors whitespace-nowrap tabular-nums"
                  >
                    <Phone className="h-4 w-4" />
                    전화 {SITE_CONFIG.phone}
                  </a>
                  <EmailLink className="inline-flex items-center gap-2 px-5 py-2.5 bg-white border border-stone-300 text-stone-800 text-xs sm:text-sm font-semibold rounded-lg hover:bg-stone-100 transition-colors whitespace-nowrap" />
                </div>
              </div>
            </div>
          )}
        </section>

        {/* 설명 (검색 엔진·AI가 읽는 정적 본문) */}
        <section className="mt-14 magazine-prose max-w-none">
          <h2>이 계산기가 계산하는 범위</h2>
          <div className="magazine-table-wrap">
            <table>
              <thead>
                <tr>
                  <th>구분</th>
                  <th>계산 대상</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>원조합원</td>
                  <td>
                    종전주택 양도 · 조합원입주권 양도(청산금 납부·수령) · 신축주택 양도(청산금
                    납부·수령)
                  </td>
                </tr>
                <tr>
                  <td>승계조합원</td>
                  <td>신축주택 양도(청산금 납부·수령)</td>
                </tr>
                <tr>
                  <td>청산금</td>
                  <td>원조합원이 수령한 청산금의 양도소득세 (세액감면 선택 가능)</td>
                </tr>
              </tbody>
            </table>
          </div>
          <ul>
            <li>
              <strong>원조합원</strong>은 관리처분계획인가 전에 종전주택을 취득한 조합원,{' '}
              <strong>승계조합원</strong>은 인가 후에 입주권을 매수한 조합원입니다.
            </li>
            <li>
              <strong>2027년 12월 31일까지의 양도분</strong>만 계산합니다. 2028년 이후 양도분은
              세법 개정안에 따라 장기보유특별공제 구조가 달라질 수 있습니다.
            </li>
          </ul>

          <h2>계산 방식</h2>
          <div className="magazine-table-wrap">
            <table>
              <thead>
                <tr>
                  <th>구분</th>
                  <th>1세대 1주택 비과세 적용</th>
                  <th>미적용</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>과세 범위</td>
                  <td>양도가액(청산금은 권리가액) 12억 원 초과분에 해당하는 양도차익</td>
                  <td>양도차익 전액</td>
                </tr>
                <tr>
                  <td>장기보유특별공제</td>
                  <td>보유 연 4% + 거주 연 4%, 최대 80% (보유 3년·거주 2년 이상)</td>
                  <td>보유 연 2%, 최대 30% (보유 3년 이상)</td>
                </tr>
                <tr>
                  <td>세율</td>
                  <td>기본세율 6~45%</td>
                  <td>기본세율 6~45%</td>
                </tr>
              </tbody>
            </table>
          </div>
          <ul>
            <li>
              <strong>원조합원 조합원입주권 양도:</strong> 양도차익을 관리처분인가 전과 후로
              나누고, 장기보유특별공제는 인가 전 양도차익에만 적용합니다. 공제용 보유기간은
              취득일부터 관리처분계획인가일까지입니다.
            </li>
            <li>
              <strong>원조합원 신축주택 양도 (청산금 납부):</strong> 양도차익을 기존건물분과
              청산금납부분으로 나누어 각각 공제율을 적용합니다. 기존건물분은 종전주택 취득일부터,
              청산금납부분은 관리처분계획인가일부터 보유기간을 계산합니다.
            </li>
            <li>
              <strong>청산금을 수령한 경우:</strong> 입주권이나 신축주택의 양도차익에서 청산금
              수령분에 해당하는 부분은 제외합니다. 수령한 청산금은 종전주택 일부를 양도한 것으로
              보아 따로 계산합니다.
            </li>
            <li>
              <strong>승계조합원 신축주택 양도:</strong> 취득가액은 입주권 매수가액과 취득
              필요경비, 본인이 납부한 청산금, 원시취득세 등을 더한 금액입니다. 보유기간과
              거주기간은 준공일부터 계산하며, 입주권으로 보유한 기간은 포함하지 않습니다.
            </li>
            <li>
              <strong>수령한 청산금:</strong> 양도차익은 종전주택의 관리처분인가 전 양도차익에
              청산금 비율(수령한 청산금 ÷ 권리가액)을 곱해 계산합니다. 양도일은 소유권이전고시일의
              다음 날이고, 고가주택 여부는 권리가액으로 판정합니다.
            </li>
            <li>
              <strong>청산금 세액감면:</strong> 적용을 선택하면 산출세액에 선택한 감면율을 곱한
              금액을 2억 원 한도로 감면하고, 감면세액의 20%를 농어촌특별세로 더합니다.
            </li>
            <li>
              지방소득세는 양도소득세(감면 후)의 10%로 계산해 총 부담세액에 포함합니다.
            </li>
          </ul>

          <h2>계산 전제와 유의사항</h2>
          <ul>
            <li>보유기간과 공제율 계산의 거주기간은 연 단위로 절사합니다.</li>
            <li>
              원조합원의 신축주택 양도에서 거주기간은 종전주택과 신축주택 거주기간을 합산합니다.
              다만 청산금납부분은 신축주택 입주 후 거주기간만 반영합니다.
            </li>
            <li>
              2027년 양도분의 기본공제 확대(10년 이상 거주, 30억 원 이하 1세대 1주택 2,500만 원)는
              2026년 세제개편안 내용을 기준으로 반영했습니다.
            </li>
            <li>
              승계조합원이 청산금을 수령한 경우의 취득가액 조정은 명문 규정이 없어, 매수가액과
              취득 필요경비에 청산금 비율을 곱한 금액을 차감하는 방식으로 계산합니다.
            </li>
            <li>
              단기 보유 세율(1년 미만 70%, 2년 미만 60%)은 조합원입주권, 승계조합원 신축주택,
              청산금, 청산금 수령 후 신축주택 계산에 반영합니다.
            </li>
            <li>
              대지지분 증가, 상가조합원, 다주택자 중과세율, 지분 계산 등은 반영하지 않습니다.
              세액감면은 청산금 계산에서 직접 선택한 경우에만 반영합니다.
            </li>
            <li>
              필요경비 인정 여부, 거주기간 산정, 비과세·감면 요건 판단은 사실관계에 따라
              달라지므로 실제 신고 전에는 반드시 개별 검토가 필요합니다.
            </li>
          </ul>
          <p>
            계산기 설계 · 검토: {SITE_CONFIG.siteName} {SITE_CONFIG.representativeName}{' '}
            {SITE_CONFIG.representativeRole}
          </p>
        </section>
      </div>
    </div>
  );
}
