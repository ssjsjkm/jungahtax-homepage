/**
 * 상속세·증여세·취득세 계산기가 함께 쓰는 화면 부품
 */
import React from 'react';
import { Phone, Plus, X } from 'lucide-react';
import { CalculatorMeta } from '../data/calculators';
import { SITE_CONFIG } from '../data/siteConfig';
import {
  PRIOR_GIFT_STATUS_LABEL,
  PRIOR_GIFT_TYPES,
  PriorGiftInput,
  PriorGiftStatus,
  PriorGiftType,
  priorGiftInfo,
} from '../lib/priorGifts';
import EmailLink from './EmailLink';
import {
  DateField,
  Field,
  formatWon,
  inputClass,
  MoneyField,
  toNumber,
} from './ReconstructionCgtCalculator';

export const selectClass = `${inputClass} pr-8`;

export function formatKoreanDate(value: string): string {
  const [y, m, d] = value.split('-').map(Number);
  return `${y}년 ${m}월 ${d}일`;
}

/** 0.035 → 3.5% (소수 둘째 자리까지) */
export function formatRate(value: number): string {
  return `${Number((value * 100).toFixed(2))}%`;
}

interface UnitFieldProps {
  id: string;
  label: string;
  hint?: string;
  value: string;
  onChange: (value: string) => void;
  unit: string;
  placeholder?: string;
  decimal?: boolean;
}

export function UnitField({ id, label, hint, value, onChange, unit, placeholder, decimal }: UnitFieldProps) {
  return (
    <Field id={id} label={label} hint={hint}>
      <div className="relative">
        <input
          id={id}
          type="text"
          inputMode={decimal ? 'decimal' : 'numeric'}
          autoComplete="off"
          placeholder={placeholder ?? '0'}
          value={value}
          onChange={(event) =>
            onChange(event.target.value.replace(decimal ? /[^0-9.]/g : /[^0-9]/g, ''))
          }
          className={`${inputClass} pr-9 text-right`}
        />
        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-stone-500">
          {unit}
        </span>
      </div>
    </Field>
  );
}

interface SelectFieldProps {
  id: string;
  label: string;
  hint?: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
}

export function SelectField({ id, label, hint, value, onChange, options }: SelectFieldProps) {
  return (
    <Field id={id} label={label} hint={hint}>
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={selectClass}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </Field>
  );
}

interface YesNoCardProps {
  id: string;
  question: string;
  /** 판단 포인트: 왜 묻는지, 어떻게 반영되는지 */
  point?: string;
  value: boolean;
  onChange: (value: boolean) => void;
  yes?: string;
  no?: string;
  /** '예'일 때 펼쳐지는 입력 */
  children?: React.ReactNode;
}

/** 예/아니오 질문 카드. '예'를 고르면 금액 등 추가 입력이 열림 */
export function YesNoCard({
  id,
  question,
  point,
  value,
  onChange,
  yes = '예',
  no = '아니오',
  children,
}: YesNoCardProps) {
  const button = (selected: boolean) =>
    `px-4 py-1.5 text-xs sm:text-sm font-semibold transition-colors ${
      selected ? 'bg-[#142d54] text-white' : 'bg-white text-stone-700 hover:bg-stone-100'
    }`;
  return (
    <div
      className={`rounded-lg border p-4 ${value ? 'border-[#142d54] bg-[#f6f8fb]' : 'border-stone-200 bg-white'}`}
    >
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
        <p id={`${id}-label`} className="text-sm font-semibold text-stone-900 leading-relaxed">
          {question}
        </p>
        <div
          role="radiogroup"
          aria-labelledby={`${id}-label`}
          className="inline-flex shrink-0 self-start overflow-hidden rounded-md border border-stone-300"
        >
          <button
            type="button"
            role="radio"
            aria-checked={!value}
            data-testid={`${id}-no`}
            onClick={() => onChange(false)}
            className={button(!value)}
          >
            {no}
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={value}
            data-testid={`${id}-yes`}
            onClick={() => onChange(true)}
            className={`${button(value)} border-l border-stone-300`}
          >
            {yes}
          </button>
        </div>
      </div>
      {point && <p className="mt-2 text-xs text-stone-600 leading-relaxed">{point}</p>}
      {value && children && <div className="mt-4">{children}</div>}
    </div>
  );
}

export interface ResultRow {
  label: string;
  value: string;
  note?: string;
  strong?: boolean;
}

export function RowList({ rows }: { rows: ResultRow[] }) {
  return (
    <dl className="divide-y divide-stone-200 border-t border-b border-stone-200">
      {rows.map((row) => (
        <div
          key={row.label}
          className="py-3 flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1 sm:gap-6"
        >
          <dt className="text-sm text-stone-700">
            <span className={row.strong ? 'font-semibold text-stone-900' : ''}>{row.label}</span>
            {row.note && <span className="block text-xs text-stone-500 mt-0.5">{row.note}</span>}
          </dt>
          <dd
            className={`text-sm tabular-nums sm:text-right sm:whitespace-nowrap ${
              row.strong ? 'font-semibold text-stone-900' : 'text-stone-800'
            }`}
          >
            {row.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export type Tone = 'in' | 'out' | 'warn';

export interface ReflectRow {
  key: string;
  label: string;
  sub?: string;
  /** 입력한 금액 */
  input?: string;
  /** 계산에 반영된 금액 */
  applied: string;
  /** 처리 결과 */
  status: string;
  tone: Tone;
  reason?: string;
}

const toneClass: Record<Tone, string> = {
  in: 'bg-[#eef2f6] text-[#142d54]',
  out: 'bg-stone-100 text-stone-600',
  warn: 'bg-amber-50 text-amber-800 border border-amber-200',
};

/** 반영 내역: 입력한 항목이 계산에 어떻게 들어갔는지 한 줄씩 */
export function ReflectList({ rows }: { rows: ReflectRow[] }) {
  return (
    <ul className="divide-y divide-stone-200 border-t border-b border-stone-200">
      {rows.map((row) => (
        <li key={row.key} className="py-3">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <p className="text-sm text-stone-800">
              {row.label}
              {row.sub && <span className="ml-2 text-xs text-stone-500">{row.sub}</span>}
            </p>
            <p className="text-sm tabular-nums text-stone-900 whitespace-nowrap">{row.applied}</p>
          </div>
          <div className="mt-1.5 flex flex-wrap items-center gap-2">
            <span
              className={`inline-block rounded px-2 py-0.5 text-xs font-semibold ${toneClass[row.tone]}`}
            >
              {row.status}
            </span>
            {row.input && <span className="text-xs text-stone-500 tabular-nums">입력 {row.input}</span>}
          </div>
          {row.reason && <p className="mt-1.5 text-xs text-stone-600 leading-relaxed">{row.reason}</p>}
        </li>
      ))}
    </ul>
  );
}

export function NoteBox({ notes }: { notes: string[] }) {
  if (notes.length === 0) return null;
  return (
    <ul className="rounded-md bg-amber-50 border border-amber-200 px-4 py-3 space-y-1.5 text-xs sm:text-sm text-stone-800 leading-relaxed">
      {notes.map((note) => (
        <li key={note}>{note}</li>
      ))}
    </ul>
  );
}

export function CalcHeader({
  calculator,
  intro,
  badge,
}: {
  calculator: CalculatorMeta;
  intro: string;
  badge: string;
}) {
  return (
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
      <p className="mt-4 text-sm sm:text-base text-stone-700 leading-relaxed max-w-2xl">{intro}</p>
      <p className="mt-3 inline-block rounded-md bg-[#eef2f6] px-3 py-1.5 text-xs font-semibold text-[#142d54]">
        {badge}
      </p>
    </header>
  );
}

export function ResetBar({ onReset }: { onReset: () => void }) {
  return (
    <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-stone-200">
      <button
        type="button"
        onClick={onReset}
        className="mt-5 inline-flex items-center px-4 py-2 text-stone-600 text-xs sm:text-sm font-medium rounded-lg hover:bg-stone-100 transition-colors"
      >
        입력 지우기
      </button>
      <p className="mt-5 text-xs text-stone-500">
        입력한 값은 이 화면에서만 계산되며 저장되거나 전송되지 않습니다.
      </p>
    </div>
  );
}

export function EmptyOrErrors({ touched, errors }: { touched: boolean; errors: string[] }) {
  if (!touched) {
    return (
      <div className="bg-white border border-dashed border-stone-300 rounded-xl p-8 text-center text-sm text-stone-600">
        값을 입력하면 계산 결과가 여기에 표시됩니다.
      </div>
    );
  }
  if (errors.length === 0) return null;
  return (
    <div className="bg-white border border-stone-200 rounded-xl p-6 sm:p-8">
      <p className="text-sm font-semibold text-stone-900 mb-3">아래 항목을 확인하면 결과가 표시됩니다.</p>
      <ul className="list-disc pl-5 space-y-1.5 text-sm text-stone-700">
        {errors.map((message) => (
          <li key={message}>{message}</li>
        ))}
      </ul>
    </div>
  );
}

export function ConsultFooter({ title, body }: { title: string; body: string }) {
  return (
    <div className="px-6 sm:px-8 py-6 bg-stone-50 border-t border-stone-200">
      <p className="text-sm font-semibold text-stone-900">{title}</p>
      <p className="mt-1.5 text-xs sm:text-sm text-stone-600 leading-relaxed">{body}</p>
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
  );
}

export function Designer() {
  return (
    <p>
      계산기 설계 · 검토: {SITE_CONFIG.siteName} {SITE_CONFIG.representativeName}{' '}
      {SITE_CONFIG.representativeRole}
    </p>
  );
}

// ── 사전증여 입력

export interface PriorGiftForm {
  type: PriorGiftType;
  party: string;
  memo: string;
  date: string;
  amount1: string;
  amount2: string;
  years: string;
  share: string;
}

export const newPriorGift = (party: string): PriorGiftForm => ({
  type: 'cash',
  party,
  memo: '',
  date: '',
  amount1: '',
  amount2: '',
  years: '',
  share: '',
});

export const toPriorGiftInput = (form: PriorGiftForm): PriorGiftInput => ({
  type: form.type,
  party: form.party,
  memo: form.memo,
  date: form.date,
  amount1: toNumber(form.amount1),
  amount2: toNumber(form.amount2),
  years: toNumber(form.years),
  share: toNumber(form.share) / 100,
});

const PERIOD_TYPES: PriorGiftType[] = ['loan', 'freeUse', 'corporationLoan'];

interface PriorGiftEditorProps {
  idPrefix: string;
  gifts: PriorGiftForm[];
  onChange: (gifts: PriorGiftForm[]) => void;
  partyLabel: string;
  partyOptions: string[];
  max?: number;
}

/** 13개 유형의 질문을 보여 주고, 해당하는 것을 한 건씩 적는 입력 */
export function PriorGiftEditor({
  idPrefix,
  gifts,
  onChange,
  partyLabel,
  partyOptions,
  max = 20,
}: PriorGiftEditorProps) {
  const update = <K extends keyof PriorGiftForm>(index: number, key: K, value: PriorGiftForm[K]) =>
    onChange(gifts.map((gift, i) => (i === index ? { ...gift, [key]: value } : gift)));
  const add = (type: PriorGiftType) =>
    onChange([...gifts, { ...newPriorGift(partyOptions[0]), type }]);
  const handlingClass = (handling: string) =>
    handling === '합산' ? toneClass.in : handling === '비과세' ? toneClass.out : toneClass.warn;
  return (
    <div>
      <ul className="space-y-2">
        {PRIOR_GIFT_TYPES.map((info) => {
          const count = gifts.filter((gift) => gift.type === info.type).length;
          return (
            <li key={info.type} className="rounded-lg border border-stone-200 bg-white p-4">
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-stone-900 leading-relaxed">{info.question}</p>
                  <p className="mt-1.5 text-xs text-stone-600 leading-relaxed">
                    <span
                      className={`mr-2 inline-block rounded px-2 py-0.5 text-xs font-semibold ${handlingClass(info.handling)}`}
                    >
                      {info.handling === '합산배제' ? '합산하지 않음' : info.handling}
                    </span>
                    {info.howCalculated}
                  </p>
                </div>
                {gifts.length < max && (
                  <button
                    type="button"
                    data-testid={`${idPrefix}-add-${info.type}`}
                    onClick={() => add(info.type)}
                    className="inline-flex shrink-0 items-center gap-1 self-start rounded-md border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-stone-800 hover:bg-stone-100"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    해당함{count > 0 ? ` (${count}건)` : ''}
                  </button>
                )}
              </div>
            </li>
          );
        })}
      </ul>

      {gifts.length > 0 && (
        <div className="mt-5 space-y-4">
          <p className="text-xs font-semibold text-stone-600">해당하는 것 ({gifts.length}건)</p>
          {gifts.map((gift, index) => {
            const info = priorGiftInfo(gift.type);
            const id = (name: string) => `${idPrefix}-${index}-${name}`;
            return (
              <div key={index} className="rounded-lg border border-[#142d54] bg-[#f6f8fb] p-4">
                <div className="flex items-center justify-between mb-3">
                  <p className="text-sm font-semibold text-stone-900">
                    {index + 1}. {info.label}
                  </p>
                  <button
                    type="button"
                    onClick={() => onChange(gifts.filter((_, i) => i !== index))}
                    className="inline-flex items-center gap-1 text-xs text-stone-500 hover:text-stone-900"
                  >
                    <X className="h-3.5 w-3.5" />
                    삭제
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <SelectField
                    id={id('party')}
                    label={partyLabel}
                    value={gift.party}
                    onChange={(value) => update(index, 'party', value)}
                    options={partyOptions.map((option) => ({ value: option, label: option }))}
                  />
                  {!PERIOD_TYPES.includes(gift.type) && (
                    <DateField
                      id={id('date')}
                      label="증여일"
                      value={gift.date}
                      onChange={(value) => update(index, 'date', value)}
                    />
                  )}
                  <MoneyField
                    id={id('amount1')}
                    label={info.amount1Label}
                    value={gift.amount1}
                    onChange={(value) => update(index, 'amount1', value)}
                  />
                  {info.amount2Label && (
                    <MoneyField
                      id={id('amount2')}
                      label={info.amount2Label}
                      value={gift.amount2}
                      onChange={(value) => update(index, 'amount2', value)}
                    />
                  )}
                  {info.yearsLabel && (
                    <UnitField
                      id={id('years')}
                      label={info.yearsLabel}
                      unit="년"
                      decimal
                      value={gift.years}
                      onChange={(value) => update(index, 'years', value)}
                    />
                  )}
                  {info.shareLabel && (
                    <UnitField
                      id={id('share')}
                      label={info.shareLabel}
                      unit="%"
                      decimal
                      value={gift.share}
                      onChange={(value) => update(index, 'share', value)}
                    />
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/** 사전증여 한 건이 어떻게 처리됐는지 설명 */
export function priorGiftReflectRow(
  index: number,
  gift: PriorGiftInput,
  value: number,
  status: PriorGiftStatus,
  limitYears: number,
  /** 합산 대상이지만 다른 사람에게서 받은 것이라 이번 계산에는 더하지 않는 경우 */
  otherGiver = false,
): ReflectRow {
  const info = priorGiftInfo(gift.type);
  const included = status === 'Y' && !otherGiver;
  let reason = info.howCalculated;
  if (status === 'N(기간 경과)') reason = `${limitYears}년이 지나 합산하지 않습니다.`;
  if (status === '증여일 입력' || status === '증여일 확인')
    reason = '증여일을 확인해 주세요. 지금은 계산에 넣지 않았습니다.';
  if (status === 'Y' && otherGiver)
    reason = '합산 대상 증여이지만 이번 증여자와 다른 사람에게서 받은 것이라 더하지 않습니다.';
  return {
    key: `prior-${index}`,
    label: info.label,
    sub: gift.party,
    input: formatWon(gift.amount1),
    applied: included ? formatWon(value) : formatWon(0),
    status: otherGiver && status === 'Y' ? '다른 사람에게서 받음' : PRIOR_GIFT_STATUS_LABEL[status],
    tone: included ? 'in' : status === '합산배제' || status.startsWith('증여일') ? 'warn' : 'out',
    reason,
  };
}
