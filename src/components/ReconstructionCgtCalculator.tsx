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
  SCENARIO_LABELS,
  validateCgtInput,
} from '../lib/reconstructionCgt';
import EmailLink from './EmailLink';

interface FormState {
  scenario: Scenario;
  exemption: boolean;
  acquisitionDate: string;
  acquisitionPrice: string;
  acquisitionExpenses: string;
  transferDate: string;
  transferPrice: string;
  transferExpenses: string;
  residenceYears: string;
  dispositionDate: string;
  assessedValue: string;
  paidContribution: string;
  newResidenceYears: string;
  newAcquisitionTax: string;
}

const EMPTY_FORM: FormState = {
  scenario: 'house',
  exemption: true,
  acquisitionDate: '',
  acquisitionPrice: '',
  acquisitionExpenses: '',
  transferDate: '',
  transferPrice: '',
  transferExpenses: '',
  residenceYears: '',
  dispositionDate: '',
  assessedValue: '',
  paidContribution: '',
  newResidenceYears: '',
  newAcquisitionTax: '',
};

/** 시나리오별 예시 값 (실제 사례가 아닌 설명용 숫자) */
const EXAMPLES: Record<Scenario, Partial<FormState>> = {
  house: {
    acquisitionDate: '2016-08-11',
    acquisitionPrice: '1200000000',
    acquisitionExpenses: '40000000',
    transferDate: '2026-12-15',
    transferPrice: '3400000000',
    transferExpenses: '15000000',
    residenceYears: '10',
  },
  right: {
    acquisitionDate: '2016-08-11',
    acquisitionPrice: '1200000000',
    acquisitionExpenses: '40000000',
    dispositionDate: '2027-01-10',
    assessedValue: '2500000000',
    paidContribution: '420000000',
    transferDate: '2027-06-30',
    transferPrice: '3400000000',
    transferExpenses: '15000000',
    residenceYears: '10',
  },
  newHouse: {
    acquisitionDate: '2010-05-03',
    acquisitionPrice: '700000000',
    acquisitionExpenses: '40000000',
    dispositionDate: '2019-05-20',
    assessedValue: '1500000000',
    paidContribution: '350000000',
    transferDate: '2027-10-01',
    transferPrice: '3100000000',
    transferExpenses: '20000000',
    residenceYears: '6',
    newResidenceYears: '3',
    newAcquisitionTax: '12432000',
  },
};

const SCENARIO_HELP: Record<Scenario, string> = {
  house: '관리처분계획인가가 나기 전에 종전주택을 주택 상태로 파는 경우입니다.',
  right:
    '관리처분계획인가 후 준공 전에 조합원입주권 상태로 파는 경우입니다. 장기보유특별공제는 인가 전 양도차익에만 적용됩니다.',
  newHouse:
    '재건축·재개발이 끝나 준공된 신축주택을 파는 경우입니다. 양도차익을 기존건물분과 청산금납부분으로 나누어 공제합니다.',
};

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

interface MoneyFieldProps {
  id: string;
  label: string;
  hint?: string;
  value: string;
  onChange: (value: string) => void;
}

function MoneyField({ id, label, hint, value, onChange }: MoneyFieldProps) {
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

interface ResultRow {
  label: string;
  value: string;
  note?: string;
  strong?: boolean;
}

function buildRows(result: CgtResult): ResultRow[] {
  const rows: ResultRow[] = [];

  if (result.preDispositionGain !== undefined && result.postDispositionGain !== undefined) {
    rows.push({
      label: '관리처분인가 전 양도차익',
      value: formatWon(result.preDispositionGain),
      note: '권리가액 − 취득가액 − 취득 필요경비',
    });
    rows.push({
      label: '관리처분인가 후 양도차익',
      value: formatWon(result.postDispositionGain),
      note:
        result.scenario === 'newHouse'
          ? '양도가액 − (권리가액 + 청산금) − 양도 필요경비 − 원시취득세 등'
          : '양도가액 − (권리가액 + 청산금) − 양도 필요경비',
    });
  }

  rows.push({
    label: '전체 양도차익',
    value: formatWon(result.totalGain),
    note:
      result.scenario === 'house' ? '양도가액 − 취득가액 − 필요경비' : '인가 전 + 인가 후',
    strong: true,
  });

  if (result.exemption) {
    rows.push({
      label: '과세대상 양도차익',
      value: formatWon(result.taxableGain),
      note: result.fullyExempt
        ? '양도가액 12억 원 이하 — 전액 비과세'
        : `12억 원 초과분만 과세 (과세비율 ${formatPercent(result.taxableRatio)})`,
    });
  } else {
    rows.push({
      label: '과세대상 양도차익',
      value: formatWon(result.taxableGain),
      note: '비과세 미적용 — 양도차익 전액 과세',
    });
  }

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
    rows.push({
      label: `${prefix}장기보유특별공제율`,
      value: formatPercent(part.totalRate),
      note,
    });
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
      ? '10년 이상 거주 · 양도가액 30억 원 이하 1세대 1주택 확대 공제 (2026년 세제개편안 기준)'
      : undefined,
  });
  rows.push({ label: '과세표준', value: formatWon(result.taxBase), strong: true });
  rows.push({
    label: '세율',
    value: formatPercent(result.taxRate),
    note: `누진공제 ${formatWon(result.progressiveDeduction)}`,
  });
  rows.push({ label: '양도소득세', value: formatWon(result.incomeTax) });
  rows.push({ label: '지방소득세', value: formatWon(result.localTax), note: '양도소득세의 10%' });

  return rows;
}

interface Props {
  calculator: CalculatorMeta;
}

export default function ReconstructionCgtCalculator({ calculator }: Props) {
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [touched, setTouched] = useState(false);

  const update = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setTouched(true);
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const needsDisposition = form.scenario !== 'house';
  const isNewHouse = form.scenario === 'newHouse';

  const input: CgtInput = useMemo(
    () => ({
      scenario: form.scenario,
      exemption: form.exemption,
      acquisitionDate: form.acquisitionDate,
      acquisitionPrice: toNumber(form.acquisitionPrice),
      acquisitionExpenses: toNumber(form.acquisitionExpenses),
      transferDate: form.transferDate,
      transferPrice: toNumber(form.transferPrice),
      transferExpenses: toNumber(form.transferExpenses),
      residenceYears: toNumber(form.residenceYears),
      dispositionDate: form.dispositionDate,
      assessedValue: toNumber(form.assessedValue),
      paidContribution: toNumber(form.paidContribution),
      newResidenceYears: toNumber(form.newResidenceYears),
      newAcquisitionTax: toNumber(form.newAcquisitionTax),
    }),
    [form],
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
      ...EMPTY_FORM,
      scenario: prev.scenario,
      exemption: prev.exemption,
      ...EXAMPLES[prev.scenario],
    }));
  };

  const reset = () => {
    setTouched(false);
    setForm((prev) => ({ ...EMPTY_FORM, scenario: prev.scenario, exemption: prev.exemption }));
  };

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
            재건축·재개발 원조합원이 종전주택, 조합원입주권, 준공 후 신축주택을 양도할 때의
            양도소득세를 단계별 계산 과정과 함께 확인할 수 있습니다.
          </p>
          <p className="mt-3 inline-block rounded-md bg-[#eef2f6] px-3 py-1.5 text-xs font-semibold text-[#142d54]">
            {CGT_PARAMS.basisLabel} · 원조합원 전용
          </p>
        </header>

        {/* 입력 */}
        <section
          aria-label="계산 조건 입력"
          className="bg-white border border-stone-200 rounded-xl p-6 sm:p-8 shadow-sm space-y-8"
        >
          <fieldset>
            <legend className="text-sm font-semibold text-stone-900 mb-3">1. 언제 양도하나요?</legend>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {(Object.keys(SCENARIO_LABELS) as Scenario[]).map((key) => {
                const [timing, kind] = SCENARIO_LABELS[key].split(' — ');
                const selected = form.scenario === key;
                return (
                  <label
                    key={key}
                    className={`cursor-pointer rounded-lg border px-4 py-3 transition-colors ${
                      selected
                        ? 'border-[#142d54] bg-[#142d54] text-white'
                        : 'border-stone-300 bg-white text-stone-800 hover:border-stone-400'
                    }`}
                  >
                    <input
                      type="radio"
                      name="scenario"
                      value={key}
                      checked={selected}
                      onChange={() => update('scenario', key)}
                      className="sr-only"
                    />
                    <span className={`block text-xs ${selected ? 'text-stone-200' : 'text-stone-500'}`}>
                      {timing}
                    </span>
                    <span className="block text-sm font-semibold mt-0.5">{kind}</span>
                  </label>
                );
              })}
            </div>
            <p className="mt-3 text-xs sm:text-sm text-stone-600 leading-relaxed">
              {SCENARIO_HELP[form.scenario]}
            </p>
          </fieldset>

          <fieldset>
            <legend className="text-sm font-semibold text-stone-900 mb-3">
              2. 1세대 1주택 비과세를 적용하나요?
            </legend>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {[
                {
                  value: true,
                  title: '적용',
                  desc: '양도가액 12억 원 초과분만 과세, 보유·거주 공제(표2)',
                },
                {
                  value: false,
                  title: '미적용',
                  desc: '양도차익 전액 과세, 보유기간 공제(표1)',
                },
              ].map((option) => {
                const selected = form.exemption === option.value;
                return (
                  <label
                    key={option.title}
                    className={`cursor-pointer rounded-lg border px-4 py-3 transition-colors ${
                      selected
                        ? 'border-[#142d54] bg-[#142d54] text-white'
                        : 'border-stone-300 bg-white text-stone-800 hover:border-stone-400'
                    }`}
                  >
                    <input
                      type="radio"
                      name="exemption"
                      checked={selected}
                      onChange={() => update('exemption', option.value)}
                      className="sr-only"
                    />
                    <span className="block text-sm font-semibold">{option.title}</span>
                    <span className={`block text-xs mt-0.5 ${selected ? 'text-stone-200' : 'text-stone-500'}`}>
                      {option.desc}
                    </span>
                  </label>
                );
              })}
            </div>
            <p className="mt-3 text-xs sm:text-sm text-stone-600 leading-relaxed">
              비과세 요건 충족 여부는 세대 구성, 다른 주택 보유 여부, 보유·거주기간 등에 따라
              달라집니다. 이 계산기는 요건을 판정하지 않으므로 직접 선택해 주세요. 판단이 어려우면
              상담을 통해 먼저 확인하시기 바랍니다.
            </p>
          </fieldset>

          <fieldset>
            <legend className="text-sm font-semibold text-stone-900 mb-4">3. 종전주택 취득</legend>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-5">
              <Field id="acquisitionDate" label="취득일 (잔금일)">
                <input
                  id="acquisitionDate"
                  type="date"
                  value={form.acquisitionDate}
                  onChange={(event) => update('acquisitionDate', event.target.value)}
                  className={inputClass}
                />
              </Field>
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
              <Field
                id="residenceYears"
                label="종전주택 거주기간"
                hint="주민등록 기준 실제 거주한 기간. 소수 입력 가능 (예: 8.5)"
              >
                <div className="relative">
                  <input
                    id="residenceYears"
                    type="text"
                    inputMode="decimal"
                    autoComplete="off"
                    placeholder="0"
                    value={form.residenceYears}
                    onChange={(event) =>
                      update('residenceYears', event.target.value.replace(/[^0-9.]/g, ''))
                    }
                    className={`${inputClass} pr-9 text-right`}
                  />
                  <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-stone-500">
                    년
                  </span>
                </div>
              </Field>
            </div>
          </fieldset>

          {needsDisposition && (
            <fieldset>
              <legend className="text-sm font-semibold text-stone-900 mb-4">4. 정비사업 내용</legend>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-5">
                <Field id="dispositionDate" label="관리처분계획인가일">
                  <input
                    id="dispositionDate"
                    type="date"
                    value={form.dispositionDate}
                    onChange={(event) => update('dispositionDate', event.target.value)}
                    className={inputClass}
                  />
                </Field>
                <MoneyField
                  id="assessedValue"
                  label="종전자산 평가액 (권리가액)"
                  hint="관리처분계획상 가격"
                  value={form.assessedValue}
                  onChange={(value) => update('assessedValue', value)}
                />
                <MoneyField
                  id="paidContribution"
                  label="납부한 청산금 (분담금)"
                  hint="양도인이 실제로 납부한 금액. 양수인이 승계하는 잔여 분담금은 제외"
                  value={form.paidContribution}
                  onChange={(value) => update('paidContribution', value)}
                />
                {isNewHouse && (
                  <>
                    <Field
                      id="newResidenceYears"
                      label="신축주택 입주 후 거주기간"
                      hint="준공 후 신축주택에 실제 거주한 기간"
                    >
                      <div className="relative">
                        <input
                          id="newResidenceYears"
                          type="text"
                          inputMode="decimal"
                          autoComplete="off"
                          placeholder="0"
                          value={form.newResidenceYears}
                          onChange={(event) =>
                            update('newResidenceYears', event.target.value.replace(/[^0-9.]/g, ''))
                          }
                          className={`${inputClass} pr-9 text-right`}
                        />
                        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-stone-500">
                          년
                        </span>
                      </div>
                    </Field>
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
              {needsDisposition ? '5. 양도' : '4. 양도'}
            </legend>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-5">
              <Field id="transferDate" label="양도일 (잔금일)" hint="2027년 12월 31일까지 계산됩니다.">
                <input
                  id="transferDate"
                  type="date"
                  max={CGT_PARAMS.lastSupportedTransferDate}
                  value={form.transferDate}
                  onChange={(event) => update('transferDate', event.target.value)}
                  className={inputClass}
                />
              </Field>
              <MoneyField
                id="transferPrice"
                label="양도가액"
                hint="양도인이 실제로 받는 금액"
                value={form.transferPrice}
                onChange={(value) => update('transferPrice', value)}
              />
              <MoneyField
                id="transferExpenses"
                label="양도 관련 필요경비"
                hint="중개보수 등"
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
                아래 항목을 입력하면 결과가 표시됩니다.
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
                <p className="text-xs sm:text-sm text-stone-200">
                  {SCENARIO_LABELS[result.scenario]} · 1세대 1주택 비과세{' '}
                  {result.exemption ? '적용' : '미적용'}
                </p>
                <p className="mt-3 text-sm text-stone-200">총 부담세액 (지방소득세 포함)</p>
                <p className="mt-1 text-3xl sm:text-4xl font-serif font-bold tabular-nums">
                  {formatWon(result.totalTax)}
                </p>
                <p className="mt-4 text-sm text-stone-100 tabular-nums">
                  세후 순현금 {formatWon(result.netCash)}
                </p>
                {result.fullyExempt && (
                  <p className="mt-3 text-sm text-stone-100">
                    양도가액이 12억 원 이하이므로 전액 비과세로 계산했습니다.
                  </p>
                )}
              </div>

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

                {!result.exemption && (
                  <p className="mt-4 text-xs sm:text-sm text-stone-600 leading-relaxed">
                    비과세 미적용 계산은 기본세율과 일반 장기보유특별공제(표1)를 적용한 결과입니다.
                    다주택자 중과세율, 단기 보유 세율, 장기보유특별공제 배제에 해당하는 경우는
                    반영하지 않았으므로 해당될 수 있으면 상담을 통해 확인해 주세요.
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
          <ul>
            <li>
              <strong>원조합원</strong>(관리처분계획인가 전에 종전주택을 취득한 조합원)의 양도만
              계산합니다. 승계조합원은 계산 방식이 다르므로 대상이 아닙니다.
            </li>
            <li>
              <strong>2027년 12월 31일까지의 양도분</strong>만 계산합니다. 2028년 이후 양도분은
              세법 개정안에 따라 장기보유특별공제 구조가 달라질 수 있습니다.
            </li>
            <li>
              양도 시점에 따라 <strong>주택 양도</strong>(관리처분인가 전),{' '}
              <strong>조합원입주권 양도</strong>(인가 후 준공 전),{' '}
              <strong>신축주택 양도</strong>(준공 후) 세 가지를 계산합니다.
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
                  <td>양도가액 12억 원 초과분에 해당하는 양도차익</td>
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
              <strong>조합원입주권 양도:</strong> 양도차익을 관리처분인가 전과 후로 나누고,
              장기보유특별공제는 인가 전 양도차익에만 적용합니다. 보유기간은 취득일부터
              관리처분계획인가일까지로 계산합니다.
            </li>
            <li>
              <strong>준공 후 신축주택 양도:</strong> 양도차익을 기존건물분과 청산금납부분으로
              나누어 각각 공제율을 적용합니다. 기존건물분은 종전주택 취득일부터, 청산금납부분은
              관리처분계획인가일부터 보유기간을 계산합니다.
            </li>
            <li>지방소득세는 양도소득세의 10%로 계산해 총 부담세액에 포함합니다.</li>
          </ul>

          <h2>계산 전제와 유의사항</h2>
          <ul>
            <li>보유기간과 공제율 계산의 거주기간은 연 단위로 절사합니다.</li>
            <li>
              준공 후 양도에서 기존건물분의 거주기간은 종전주택과 신축주택 거주기간을 합산하고,
              청산금납부분은 신축주택 입주 후 거주기간만 반영합니다.
            </li>
            <li>
              2027년 양도분의 기본공제 확대(10년 이상 거주, 양도가액 30억 원 이하 1세대 1주택
              2,500만 원)는 2026년 세제개편안 내용을 기준으로 반영했습니다.
            </li>
            <li>
              대지지분 증가, 상가조합원, 다주택자 중과세율, 단기 보유 세율, 지분 계산, 감면 등은
              반영하지 않습니다.
            </li>
            <li>
              필요경비 인정 여부, 거주기간 산정, 비과세 요건 판단은 사실관계에 따라 달라지므로
              실제 신고 전에는 반드시 개별 검토가 필요합니다.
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
