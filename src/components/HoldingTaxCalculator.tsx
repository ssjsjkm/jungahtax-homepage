import React, { useMemo, useState } from 'react';
import { Phone } from 'lucide-react';
import { CalculatorMeta } from '../data/calculators';
import { HOLDING_TAX_PARAMS } from '../data/holdingTaxParams';
import { SITE_CONFIG } from '../data/siteConfig';
import {
  calculateHoldingTax,
  ComprehensiveTaxResult,
  HoldingTaxInput,
  HoldingTaxResult,
  validateHoldingTaxInput,
} from '../lib/holdingTax';
import EmailLink from './EmailLink';
import {
  ChoiceGroup,
  DateField,
  Field,
  formatPercent,
  formatWon,
  inputClass,
  MoneyField,
  toNumber,
  YearsField,
} from './ReconstructionCgtCalculator';

interface FormState {
  taxYear: string;
  priceMode: 'public' | 'market';
  publicPrice: string;
  marketPrice: string;
  marketRatio: string;
  oneHouse: boolean;
  residing: boolean;
  residenceYears: string;
  acquisitionDate: string;
  ownership: 'single' | 'joint';
  birthDateA: string;
  shareA: string;
  birthDateB: string;
}

const INITIAL_FORM: FormState = {
  taxYear: String(HOLDING_TAX_PARAMS.taxYears[0]),
  priceMode: 'public',
  publicPrice: '',
  marketPrice: '',
  marketRatio: '70',
  oneHouse: true,
  residing: true,
  residenceYears: '',
  acquisitionDate: '',
  ownership: 'single',
  birthDateA: '',
  shareA: '50',
  birthDateB: '',
};

interface ResultRow {
  label: string;
  value: string;
  note?: string;
  strong?: boolean;
}

function RowList({ rows }: { rows: ResultRow[] }) {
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
            className={`text-sm tabular-nums whitespace-nowrap sm:text-right ${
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

function propertyRows(result: HoldingTaxResult, publicPrice: number): ResultRow[] {
  const p = result.propertyTax;
  return [
    {
      label: '재산세 과세표준',
      value: formatWon(p.taxBase),
      note: `공시가격 ${formatWon(publicPrice)} × 공정시장가액비율 ${formatPercent(p.fairMarketRatio)}`,
    },
    {
      label: '재산세 본세',
      value: formatWon(p.mainTax),
      note: p.oneHouseRateApplied
        ? '1세대 1주택 특례세율 (공시가격 9억 원 이하)'
        : '표준세율 0.1~0.4%',
    },
    { label: '도시지역분', value: formatWon(p.urbanAreaTax), note: '과세표준의 0.14%' },
    { label: '지방교육세', value: formatWon(p.localEducationTax), note: '재산세 본세의 20%' },
    { label: '재산세 합계', value: formatWon(p.total), strong: true },
  ];
}

function comprehensiveRows(r: ComprehensiveTaxResult, withCredits: boolean): ResultRow[] {
  if (r.taxBase === 0) {
    return [
      {
        label: '종합부동산세',
        value: formatWon(0),
        note:
          r.price <= r.threshold
            ? `공시가격 ${formatWon(r.price)}이 납세의무 기준 ${formatWon(r.threshold)} 이하`
            : `공시가격이 기본공제 ${formatWon(r.deduction)} 이하`,
        strong: true,
      },
    ];
  }
  const rows: ResultRow[] = [
    {
      label: '과세표준',
      value: formatWon(r.taxBase),
      note: `(공시가격 ${formatWon(r.price)} − 기본공제 ${formatWon(r.deduction)}) × 공정시장가액비율 ${formatPercent(HOLDING_TAX_PARAMS.comprehensiveTax.fairMarketRatio)}`,
    },
    { label: '산출세액', value: formatWon(r.grossTax), note: `최고 구간 세율 ${formatPercent(r.rate)}` },
    {
      label: '재산세 중복분 차감',
      value: `− ${formatWon(r.propertyTaxOverlap)}`,
      note: '간이 계산: 과세표준 × 재산세 공정시장가액비율 × 0.4%',
    },
  ];
  if (withCredits) {
    const longTerm = Math.max(r.holdingCreditRate, r.residenceCreditRate);
    const parts: string[] = [];
    parts.push(`연령${r.age !== null ? ` 만 ${r.age}세` : ''} ${formatPercent(r.ageCreditRate)}`);
    parts.push(
      r.holdingCreditRate > r.residenceCreditRate
        ? `보유 ${r.holdingYears}년 ${formatPercent(longTerm)}`
        : `거주기간 ${formatPercent(longTerm)}`,
    );
    rows.push({
      label: '세액공제',
      value: `− ${formatWon(r.credit)}`,
      note: `${parts.join(' + ')} = ${formatPercent(r.creditRate)}${r.creditCapped ? ' → 공제액 한도 적용' : ''}`,
    });
  }
  rows.push({ label: '종합부동산세', value: formatWon(r.tax), strong: true });
  rows.push({ label: '농어촌특별세', value: formatWon(r.ruralSpecialTax), note: '종합부동산세의 20%' });
  return rows;
}

interface Props {
  calculator: CalculatorMeta;
}

export default function HoldingTaxCalculator({ calculator }: Props) {
  const [form, setForm] = useState<FormState>(INITIAL_FORM);
  const [touched, setTouched] = useState(false);

  const update = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setTouched(true);
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const publicPrice =
    form.priceMode === 'public'
      ? toNumber(form.publicPrice)
      : Math.round((toNumber(form.marketPrice) * toNumber(form.marketRatio)) / 100);
  const isJoint = form.ownership === 'joint';

  const input: HoldingTaxInput = useMemo(
    () => ({
      taxYear: Number(form.taxYear),
      publicPrice,
      oneHouse: form.oneHouse,
      residing: form.residing,
      residenceYears: toNumber(form.residenceYears),
      acquisitionDate: form.acquisitionDate,
      ownership: form.ownership,
      birthDateA: form.birthDateA,
      shareA: toNumber(form.shareA) / 100,
      birthDateB: form.birthDateB,
    }),
    [form, publicPrice],
  );

  const errors = useMemo(() => validateHoldingTaxInput(input), [input]);
  const result = useMemo(() => (errors.length === 0 ? calculateHoldingTax(input) : null), [
    input,
    errors,
  ]);

  const reset = () => {
    setTouched(false);
    setForm((prev) => ({
      ...INITIAL_FORM,
      taxYear: prev.taxYear,
      oneHouse: prev.oneHouse,
      residing: prev.residing,
      ownership: prev.ownership,
      priceMode: prev.priceMode,
    }));
  };

  let step = 0;
  const nextStep = () => {
    step += 1;
    return step;
  };

  const yearLabel = (year: number) => (year >= 2028 ? '2028년 이후' : `${year}년`);
  const methodLabel: Record<HoldingTaxResult['appliedMethod'], string> = {
    single: '단독명의',
    special: '공동명의 1주택 특례 (1인 납세의무자)',
    separate: '부부 각자 과세',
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
            주택 1채의 재산세와 종합부동산세를 공시가격으로 계산합니다. 2027년부터 바뀌는
            종합부동산세 기본공제와 세율, 거주기간 세액공제를 반영했습니다.
          </p>
          <p className="mt-3 inline-block rounded-md bg-[#eef2f6] px-3 py-1.5 text-xs font-semibold text-[#142d54]">
            {HOLDING_TAX_PARAMS.basisLabel} · 주택 1채 기준
          </p>
        </header>

        {/* 입력 */}
        <section
          aria-label="계산 조건 입력"
          className="bg-white border border-stone-200 rounded-xl p-6 sm:p-8 shadow-sm space-y-8"
        >
          <fieldset>
            <legend className="text-sm font-semibold text-stone-900 mb-3">
              {nextStep()}. 어느 해의 보유세인가요?
            </legend>
            <ChoiceGroup
              name="taxYear"
              columns={2}
              options={HOLDING_TAX_PARAMS.taxYears.map((year) => ({
                value: String(year),
                title: yearLabel(year),
                desc:
                  year >= 2028
                    ? '주택 가액 기준 단일 세율, 거주기간 공제만'
                    : '6월 1일 기준. 거주공제와 보유공제 중 큰 쪽',
              }))}
              value={form.taxYear}
              onChange={(value) => update('taxYear', value)}
            />
            <p className="mt-3 text-xs sm:text-sm text-stone-600 leading-relaxed">
              보유세는 매년 6월 1일 현재 소유자에게 부과됩니다.
            </p>
          </fieldset>

          <fieldset>
            <legend className="text-sm font-semibold text-stone-900 mb-3">
              {nextStep()}. 1세대 1주택인가요?
            </legend>
            <ChoiceGroup
              name="oneHouse"
              columns={2}
              options={[
                { value: true, title: '1세대 1주택', desc: '세대 전체가 이 주택 1채만 보유' },
                { value: false, title: '그 외', desc: '세대 내 다른 주택이 있는 경우 등' },
              ]}
              value={form.oneHouse}
              onChange={(value) => update('oneHouse', value)}
            />
            <div className="mt-4">
              <p className="text-xs font-semibold text-stone-600 mb-2">
                6월 1일 현재 이 주택에 거주하나요?
              </p>
              <ChoiceGroup
                name="residing"
                columns={2}
                options={[
                  { value: true, title: '거주', desc: '종합부동산세 기본공제가 커집니다' },
                  { value: false, title: '거주하지 않음', desc: '임대 중이거나 다른 곳에 거주' },
                ]}
                value={form.residing}
                onChange={(value) => update('residing', value)}
              />
            </div>
            <p className="mt-3 text-xs sm:text-sm text-stone-600 leading-relaxed">
              1세대 1주택 해당 여부는 직접 선택해 주세요. 이 계산기는 주택 1채만 계산하므로 다른
              주택이 있다면 그 주택의 세액은 포함되지 않습니다.
            </p>
          </fieldset>

          <fieldset>
            <legend className="text-sm font-semibold text-stone-900 mb-3">
              {nextStep()}. 명의는 어떻게 되어 있나요?
            </legend>
            <ChoiceGroup
              name="ownership"
              columns={2}
              options={[
                { value: 'single' as const, title: '단독명의' },
                {
                  value: 'joint' as const,
                  title: '부부 공동명의',
                  desc: '1주택 특례와 각자 과세를 비교',
                },
              ]}
              value={form.ownership}
              onChange={(value) => update('ownership', value)}
            />
          </fieldset>

          <fieldset>
            <legend className="text-sm font-semibold text-stone-900 mb-4">
              {nextStep()}. 주택 가격
            </legend>
            <ChoiceGroup
              name="priceMode"
              columns={2}
              options={[
                {
                  value: 'public' as const,
                  title: '공시가격을 알고 있음',
                  desc: '부동산공시가격알리미에서 확인',
                },
                {
                  value: 'market' as const,
                  title: '시가로 추정',
                  desc: '시가 × 공시가격 비율',
                },
              ]}
              value={form.priceMode}
              onChange={(value) => update('priceMode', value)}
            />
            <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-5">
              {form.priceMode === 'public' ? (
                <MoneyField
                  id="publicPrice"
                  label="공시가격 (주택 전체)"
                  hint="공동주택가격 또는 개별주택가격"
                  value={form.publicPrice}
                  onChange={(value) => update('publicPrice', value)}
                />
              ) : (
                <>
                  <MoneyField
                    id="marketPrice"
                    label="예상 시가 (주택 전체)"
                    value={form.marketPrice}
                    onChange={(value) => update('marketPrice', value)}
                  />
                  <Field
                    id="marketRatio"
                    label="공시가격 ÷ 시가 비율"
                    hint="추정값입니다. 실제 공시가격과 다를 수 있으니 가능하면 공시가격을 직접 입력해 주세요."
                  >
                    <div className="relative">
                      <input
                        id="marketRatio"
                        type="text"
                        inputMode="decimal"
                        autoComplete="off"
                        value={form.marketRatio}
                        onChange={(event) =>
                          update('marketRatio', event.target.value.replace(/[^0-9.]/g, ''))
                        }
                        className={`${inputClass} pr-9 text-right`}
                      />
                      <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-stone-500">
                        %
                      </span>
                    </div>
                  </Field>
                </>
              )}
            </div>
            {form.priceMode === 'market' && publicPrice > 0 && (
              <p className="mt-3 text-xs sm:text-sm text-[#142d54] tabular-nums">
                추정 공시가격 {formatWon(publicPrice)}
              </p>
            )}
          </fieldset>

          <fieldset>
            <legend className="text-sm font-semibold text-stone-900 mb-4">
              {nextStep()}. 소유자와 보유·거주기간
            </legend>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-5">
              <DateField
                id="acquisitionDate"
                label="취득일"
                hint="2027년 보유기간 세액공제 계산에 씁니다."
                value={form.acquisitionDate}
                onChange={(value) => update('acquisitionDate', value)}
              />
              <YearsField
                id="residenceYears"
                label="거주기간"
                hint="보유기간 중 이 주택에 거주한 기간의 합계. 5년 이상부터 세액공제. 부득이한 사유로 거주하지 못한 기간(최장 4년)이 포함될 수 있으니 해당되면 더해서 입력"
                value={form.residenceYears}
                onChange={(value) => update('residenceYears', value)}
              />
              <DateField
                id="birthDateA"
                label={isJoint ? '소유자 A 생년월일' : '소유자 생년월일'}
                hint="만 60세 이상이면 연령 세액공제"
                value={form.birthDateA}
                onChange={(value) => update('birthDateA', value)}
              />
              {isJoint && (
                <>
                  <Field
                    id="shareA"
                    label="소유자 A 지분"
                    hint="나머지는 배우자(소유자 B) 지분입니다. 특례 방식의 납세의무자는 지분이 큰 사람(같으면 A)으로 계산합니다."
                  >
                    <div className="relative">
                      <input
                        id="shareA"
                        type="text"
                        inputMode="decimal"
                        autoComplete="off"
                        value={form.shareA}
                        onChange={(event) =>
                          update('shareA', event.target.value.replace(/[^0-9.]/g, ''))
                        }
                        className={`${inputClass} pr-9 text-right`}
                      />
                      <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-stone-500">
                        %
                      </span>
                    </div>
                  </Field>
                  <DateField
                    id="birthDateB"
                    label="소유자 B(배우자) 생년월일"
                    value={form.birthDateB}
                    onChange={(value) => update('birthDateB', value)}
                  />
                </>
              )}
            </div>
          </fieldset>

          <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-stone-200">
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

          {touched && errors.length > 0 && (
            <div className="bg-white border border-stone-200 rounded-xl p-6 sm:p-8">
              <p className="text-sm font-semibold text-stone-900 mb-3">
                아래 항목을 확인하면 결과가 표시됩니다.
              </p>
              <ul className="list-disc pl-5 space-y-1.5 text-sm text-stone-700">
                {errors.map((message) => (
                  <li key={message}>{message}</li>
                ))}
              </ul>
            </div>
          )}

          {touched && result && (
            <div className="bg-white border border-stone-200 rounded-xl shadow-sm overflow-hidden">
              <div className="bg-[#142d54] text-white px-6 sm:px-8 py-7">
                <p className="text-xs sm:text-sm text-stone-200">
                  {yearLabel(input.taxYear)} 과세분 · {input.oneHouse ? '1세대 1주택' : '그 외'} ·{' '}
                  {input.residing ? '거주' : '비거주'} · {methodLabel[result.appliedMethod]}
                </p>
                <p className="mt-3 text-sm text-stone-200">연간 보유세 합계</p>
                <p
                  data-testid="total-tax"
                  className="mt-1 text-3xl sm:text-4xl font-serif font-bold tabular-nums"
                >
                  {formatWon(result.total)}
                </p>
                <p className="mt-4 text-sm text-stone-100 tabular-nums">
                  재산세 {formatWon(result.propertyTax.total)} · 종합부동산세(농어촌특별세 포함){' '}
                  {formatWon(result.comprehensiveTotal)}
                </p>
              </div>

              <div className="px-6 sm:px-8 py-6 space-y-8">
                <div>
                  <h2 className="text-base font-serif font-bold text-stone-900 mb-4">재산세</h2>
                  <RowList rows={propertyRows(result, publicPrice)} />
                </div>

                {result.single && (
                  <div>
                    <h2 className="text-base font-serif font-bold text-stone-900 mb-1">
                      종합부동산세{isJoint ? ' — (가) 공동명의 1주택 특례' : ''}
                    </h2>
                    {isJoint && (
                      <p className="text-xs text-stone-500 mb-4">
                        부부 중 1인을 납세의무자로 보아 1세대 1주택자와 같이 계산합니다.
                      </p>
                    )}
                    <div className={isJoint ? '' : 'mt-4'}>
                      <RowList rows={comprehensiveRows(result.single, input.oneHouse)} />
                    </div>
                    <p className="mt-2 text-sm font-semibold text-stone-900 tabular-nums text-right">
                      종합부동산세 + 농어촌특별세 {formatWon(result.single.total)}
                    </p>
                  </div>
                )}

                {result.jointA && result.jointB && result.jointTotal !== null && (
                  <div>
                    <h2 className="text-base font-serif font-bold text-stone-900 mb-1">
                      종합부동산세 — {result.single ? '(나) ' : ''}부부 각자 과세
                    </h2>
                    <p className="text-xs text-stone-500 mb-4">
                      각자의 지분 공시가격으로 따로 계산합니다. 세액공제는 적용되지 않습니다.
                    </p>
                    <p className="text-xs font-semibold text-stone-600 mb-2">소유자 A</p>
                    <RowList rows={comprehensiveRows(result.jointA, false)} />
                    <p className="text-xs font-semibold text-stone-600 mt-5 mb-2">
                      소유자 B (배우자)
                    </p>
                    <RowList rows={comprehensiveRows(result.jointB, false)} />
                    <p className="mt-2 text-sm font-semibold text-stone-900 tabular-nums text-right">
                      종합부동산세 + 농어촌특별세 {formatWon(result.jointTotal)}
                    </p>
                  </div>
                )}

                {result.single && result.jointTotal !== null && (
                  <p className="rounded-md bg-[#eef2f6] px-4 py-3 text-xs sm:text-sm text-stone-800 leading-relaxed">
                    <strong>
                      {result.appliedMethod === 'special'
                        ? '(가) 공동명의 1주택 특례'
                        : '(나) 부부 각자 과세'}
                      가 {formatWon(Math.abs(result.single.total - result.jointTotal))} 유리합니다.
                    </strong>{' '}
                    합계에는 유리한 쪽을 반영했습니다. 개편안은 두 방식 중 적은 금액으로 과세할 수
                    있도록 하고 있습니다.
                  </p>
                )}
              </div>

              <div className="px-6 sm:px-8 py-6 bg-stone-50 border-t border-stone-200">
                <p className="text-sm font-semibold text-stone-900">
                  실제 고지 세액은 개별 사정에 따라 달라질 수 있습니다.
                </p>
                <p className="mt-1.5 text-xs sm:text-sm text-stone-600 leading-relaxed">
                  이 결과는 입력한 값과 아래 유의사항에 따른 참고용 계산이며, 세무 자문을 대신하지
                  않습니다.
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
          <h2>2027년부터 달라지는 종합부동산세</h2>
          <div className="magazine-table-wrap">
            <table>
              <thead>
                <tr>
                  <th>구분</th>
                  <th>기본공제</th>
                  <th>납세의무 기준</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>1세대 1주택</td>
                  <td>거주 14억 원 · 비거주 12억 원</td>
                  <td>공시가격 14억 원 초과</td>
                </tr>
                <tr>
                  <td>부부 공동명의 1주택 (각자)</td>
                  <td>거주 9억 원 · 비거주 6억 원</td>
                  <td>지분 공시가격 9억 원 초과</td>
                </tr>
                <tr>
                  <td>그 외</td>
                  <td>4억 원 + 5억 원 × 거주주택 비율</td>
                  <td>공시가격 합계 9억 원 초과</td>
                </tr>
              </tbody>
            </table>
          </div>
          <ul>
            <li>
              <strong>세율:</strong> 2027년은 2주택 이하 기준 0.5~3.5%, 2028년부터는 주택 수와
              관계없이 주택 가액 기준 0.5~5.0%의 단일 세율을 적용합니다.
            </li>
            <li>
              <strong>1세대 1주택 세액공제:</strong> 연령 공제(60세 20%, 65세 30%, 70세 40%)와
              거주기간 공제(5년 20%, 10년 40%, 15년 50%)를 합해 80%까지 적용합니다. 2027년에는
              보유기간 공제(5년 10%, 10년 20%, 15년 25%)와 거주기간 공제 중 큰 쪽을 적용합니다.
              공제액은 2027년 800만 원, 2028년 이후 600만 원이 한도입니다.
            </li>
            <li>
              <strong>부부 공동명의 1주택:</strong> 1인을 납세의무자로 하는 특례 방식과 부부 각자
              과세 방식의 세액을 비교합니다.
            </li>
          </ul>

          <h2>재산세 계산 방식</h2>
          <ul>
            <li>
              과세표준은 공시가격에 공정시장가액비율을 곱한 금액입니다. 주택은 60%이고, 1세대
              1주택은 공시가격 3억 원 이하 43%, 6억 원 이하 44%, 6억 원 초과 45%를 적용했습니다.
            </li>
            <li>
              세율은 0.1~0.4%이며, 공시가격 9억 원 이하 1세대 1주택은 특례세율 0.05~0.35%를
              적용합니다.
            </li>
            <li>도시지역분(과세표준의 0.14%)과 지방교육세(재산세 본세의 20%)를 더합니다.</li>
          </ul>

          <h2>유의사항</h2>
          <ul>
            <li>
              종합부동산세는 {HOLDING_TAX_PARAMS.basisLabel}으로 계산했으며, 법 공포와 시행령
              내용에 따라 달라질 수 있습니다. 공정시장가액비율은 개편안의 하한인 70%를
              적용했습니다.
            </li>
            <li>
              재산세의 1세대 1주택 공정시장가액비율 특례(43~45%)는 현재 2026년 과세분까지만 정해져
              있습니다. 2027년 이후에도 이어지는 것으로 가정했으며, 연장되지 않으면 60%가
              적용되어 재산세가 늘어납니다.
            </li>
            <li>
              주택 1채만 계산합니다. 다른 주택이 있으면 종합부동산세는 주택 공시가격을 합산해
              계산하므로 실제 세액과 다릅니다.
            </li>
            <li>
              세부담상한, 재산세 과세표준 상한, 지역자원시설세, 지방자치단체의 세율 조정과 감면,
              납부유예는 반영하지 않습니다. 재산세 중복분 차감은 간이 계산입니다.
            </li>
            <li>
              1세대 1주택 해당 여부, 거주 여부와 거주기간 인정 범위는 사실관계에 따라 달라지므로
              개별 검토가 필요합니다.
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
