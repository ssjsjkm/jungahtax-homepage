import React, { useMemo, useState } from 'react';
import { Phone, Plus, X } from 'lucide-react';
import { CalculatorMeta } from '../data/calculators';
import { CGT_PARAMS } from '../data/capitalGainsTaxParams';
import { INHERITED_PARAMS } from '../data/inheritedHouseParams';
import { SITE_CONFIG } from '../data/siteConfig';
import {
  calculateInheritedCgt,
  DeductionDetail,
  ExemptionChoice,
  GeneralResult,
  GeneralVerdict,
  HeirNote,
  HeirResult,
  heirDisplayName,
  InheritedForm,
  InheritedInput,
  OrderNote,
  SpecialStatus,
  Treatment,
  validateInheritedInput,
} from '../lib/inheritedHouseCgt';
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
} from './ReconstructionCgtCalculator';

interface HeirForm {
  name: string;
  inheritShare: string;
  transferShare: string;
  sameHousehold: boolean;
  cohabitException: boolean;
  tieOwner: boolean;
  otherHouses: string;
  multiMinority: boolean;
  otherSpecial: boolean;
  residenceStart: string;
  residenceEnd: string;
  priorCohabitYears: string;
  exemption: ExemptionChoice;
  usedBasicDeduction: string;
  extraExpenses: string;
  addShare: string;
  addDate: string;
  addPrice: string;
}

interface OtherHouseForm {
  acquisitionDate: string;
  residenceYears: string;
  livedAtDeath: boolean;
  standardPrice: string;
}

interface FormState {
  transferDate: string;
  transferPrice: string;
  inheritDate: string;
  decedentAcquisitionDate: string;
  inheritValue: string;
  form: InheritedForm;
  adjustedAtDecedentAcquisition: boolean;
  adjustedAtInheritance: boolean;
  relatedParty: boolean;
  acquisitionExpenses: string;
  transferExpenses: string;
  multipleDecedentHouses: boolean;
  mainResidenceYears: string;
  mainLivedAtDeath: boolean;
  mainStandardPrice: string;
  otherHouses: OtherHouseForm[];
  heirs: HeirForm[];
  hasGeneral: boolean;
  generalHeir: string;
  generalTransferDate: string;
  generalTransferPrice: string;
  generalAcquisitionDate: string;
  generalAcquisitionPrice: string;
  generalExpenses: string;
  generalGift: boolean;
  generalAdjusted: boolean;
  generalOtherHouses: string;
  generalShareSelf: string;
  generalShareSpouse: string;
  generalResidenceStart: string;
  generalResidenceEnd: string;
}

const newHeir = (share = ''): HeirForm => ({
  name: '',
  inheritShare: share,
  transferShare: '',
  sameHousehold: false,
  cohabitException: false,
  tieOwner: false,
  otherHouses: '0',
  multiMinority: false,
  otherSpecial: false,
  residenceStart: '',
  residenceEnd: '',
  priorCohabitYears: '',
  exemption: 'auto',
  usedBasicDeduction: '',
  extraExpenses: '',
  addShare: '',
  addDate: '',
  addPrice: '',
});

const newOtherHouse = (): OtherHouseForm => ({
  acquisitionDate: '',
  residenceYears: '',
  livedAtDeath: false,
  standardPrice: '',
});

const initialForm = (): FormState => ({
  transferDate: '',
  transferPrice: '',
  inheritDate: '',
  decedentAcquisitionDate: '',
  inheritValue: '',
  form: 'house',
  adjustedAtDecedentAcquisition: false,
  adjustedAtInheritance: false,
  relatedParty: false,
  acquisitionExpenses: '',
  transferExpenses: '',
  multipleDecedentHouses: false,
  mainResidenceYears: '',
  mainLivedAtDeath: false,
  mainStandardPrice: '',
  otherHouses: [newOtherHouse(), newOtherHouse()],
  heirs: [newHeir('100')],
  hasGeneral: false,
  generalHeir: '0',
  generalTransferDate: '',
  generalTransferPrice: '',
  generalAcquisitionDate: '',
  generalAcquisitionPrice: '',
  generalExpenses: '',
  generalGift: false,
  generalAdjusted: false,
  generalOtherHouses: '0',
  generalShareSelf: '100',
  generalShareSpouse: '0',
  generalResidenceStart: '',
  generalResidenceEnd: '',
});

const percent = (value: string) => toNumber(value) / 100;

function buildInput(form: FormState): InheritedInput {
  return {
    transferDate: form.transferDate,
    transferPrice: toNumber(form.transferPrice),
    inheritDate: form.inheritDate,
    decedentAcquisitionDate: form.decedentAcquisitionDate,
    inheritValue: toNumber(form.inheritValue),
    form: form.form,
    adjustedAtDecedentAcquisition: form.adjustedAtDecedentAcquisition,
    adjustedAtInheritance: form.adjustedAtInheritance,
    relatedParty: form.relatedParty,
    acquisitionExpenses: toNumber(form.acquisitionExpenses),
    transferExpenses: toNumber(form.transferExpenses),
    mainHouse: {
      residenceYears: toNumber(form.mainResidenceYears),
      livedAtDeath: form.mainLivedAtDeath,
      standardPrice: toNumber(form.mainStandardPrice),
    },
    otherDecedentHouses: form.multipleDecedentHouses
      ? form.otherHouses
          .filter((house) => house.acquisitionDate)
          .map((house) => ({
            acquisitionDate: house.acquisitionDate,
            residenceYears: toNumber(house.residenceYears),
            livedAtDeath: house.livedAtDeath,
            standardPrice: toNumber(house.standardPrice),
          }))
      : [],
    heirs: form.heirs.map((heir) => {
      const inheritShare = percent(heir.inheritShare);
      return {
        name: heir.name,
        inheritShare,
        transferShare: heir.transferShare === '' ? inheritShare : percent(heir.transferShare),
        sameHousehold: heir.sameHousehold,
        cohabitException: heir.sameHousehold && heir.cohabitException,
        tieOwner: heir.tieOwner,
        otherHouses: toNumber(heir.otherHouses),
        multiMinority: heir.multiMinority,
        otherSpecial: heir.otherSpecial,
        residenceStart: heir.residenceStart,
        residenceEnd: heir.residenceStart ? heir.residenceEnd : '',
        priorCohabitYears: heir.sameHousehold ? toNumber(heir.priorCohabitYears) : 0,
        exemption: heir.exemption,
        usedBasicDeduction: toNumber(heir.usedBasicDeduction),
        extraExpenses: toNumber(heir.extraExpenses),
        addShare: percent(heir.addShare),
        addDate: heir.addDate,
        addPrice: toNumber(heir.addPrice),
      };
    }),
    general: form.hasGeneral
      ? {
          heirIndex: form.heirs.length === 1 ? 0 : Number(form.generalHeir) || 0,
          transferDate: form.generalTransferDate,
          transferPrice: toNumber(form.generalTransferPrice),
          acquisitionDate: form.generalAcquisitionDate,
          acquisitionPrice: toNumber(form.generalAcquisitionPrice),
          expenses: toNumber(form.generalExpenses),
          giftFromDecedent: form.generalGift,
          adjustedArea: form.generalAdjusted,
          otherHouses: toNumber(form.generalOtherHouses),
          shareSelf: percent(form.generalShareSelf),
          shareSpouse: percent(form.generalShareSpouse),
          residenceStart: form.generalResidenceStart,
          residenceEnd: form.generalResidenceStart ? form.generalResidenceEnd : '',
        }
      : null,
  };
}

// ── 화면 문구
const SPECIAL_LABEL: Record<SpecialStatus, string> = {
  '-': '-',
  '특례 없음(후순위)': '상속주택 특례 없음 (선순위 상속주택이 아님)',
  '특례 없음(동일세대)': '상속주택 특례 없음 (동일세대 상속)',
  '상속주택(단독소유로 변경)': '상속주택 (단독소유로 바뀜)',
  '소수지분(주택 수 제외)': '공동상속주택 소수지분',
  '상속주택(소유자)': '상속주택 소유자',
};

const TREATMENT_LABEL: Record<Treatment, string> = {
  '-': '-',
  '주택 수에 포함(특례 없음)': '주택 수에 포함',
  '§155③: 주택 수에서 제외': '주택 수에서 제외 (소수지분)',
  '§155②: 상속주택 특례 대상': '상속주택 특례 대상',
};

const HEIR_NOTE_LABEL: Record<HeirNote, string> = {
  formOutOfScope:
    '조합원입주권·분양권 또는 1+1 재건축 상태로 상속받은 경우는 이 계산기의 범위 밖입니다. 세액은 참고용이며 상담이 필요합니다.',
  otherSpecial: '세대에 다른 특례주택이 있어 상담이 필요합니다.',
  multiMinority:
    '공동상속주택 소수지분이 2개 이상이면 선순위 1개만 주택 수에서 제외됩니다. 상담이 필요합니다.',
  twoOrMoreOtherHouses: '다른 주택이 2채 이상이어서 상담이 필요합니다.',
  oneOtherHouseAuto:
    '다른 주택이 1채 있어 과세로 계산했습니다. 일시적 2주택 등으로 비과세가 되는 경우에는 비과세 적용을 "적용"으로 바꿔 주세요.',
  tieOwnerNeeded: '최대지분이 같은 상속인이 여러 명입니다. 소유자로 보는 1명을 지정해 주세요.',
  cohabitCheck: '동거봉양 합가 요건에 해당하는지 확인이 필요합니다.',
  addShareUnderTwoYears: '추가 취득 지분의 보유기간이 2년 미만이어서 상담이 필요합니다.',
};

const VERDICT_LABEL: Record<GeneralVerdict, string> = {
  exemptMinority: '비과세 (상속주택 소수지분은 주택 수에서 빠져 1세대 1주택)',
  consultOtherHouses:
    '상담 필요 (나머지 주택끼리 일시적 2주택 등 일반 규정으로 따져야 합니다)',
  consultOverlap: '상담 필요 (상속주택 특례와 다른 특례가 겹칩니다)',
  taxedGift: '과세 (상속개시 전 2년 안에 피상속인에게서 증여받은 주택)',
  exemptInherited: '비과세 (상속주택 특례)',
  taxedAcquiredAfter: '과세 (일반주택을 상속개시 후에 취득)',
  taxedCounted: '과세 (상속주택이 주택 수에 포함됩니다. 일시적 2주택 등은 따로 판단)',
  taxedOwnRequirement: '과세 (일반주택의 비과세 요건 미충족)',
};

const ORDER_NOTE_LABEL: Record<Exclude<OrderNote, 'consult'>, string> = {
  generalNotCounted:
    '선택한 상속인의 "다른 주택 수"가 0으로 입력되어 있습니다. 일반주택을 포함해 다시 확인해 주세요.',
  addShareIgnored: '추가 취득 지분은 순서 비교에 반영하지 않았습니다.',
  shareSumNot100: '일반주택 지분율 합계가 100%가 아닙니다.',
};

const formatDate = (value: string) => {
  const [y, m, d] = value.split('-').map(Number);
  return `${y}년 ${m}월 ${d}일`;
};

const selectClass = `${inputClass} pr-8`;

interface YesNoProps {
  id: string;
  label: string;
  hint?: string;
  value: boolean;
  onChange: (value: boolean) => void;
  yes?: string;
  no?: string;
}

function YesNo({ id, label, hint, value, onChange, yes = '예', no = '아니오' }: YesNoProps) {
  return (
    <Field id={id} label={label} hint={hint}>
      <select
        id={id}
        value={value ? 'Y' : 'N'}
        onChange={(event) => onChange(event.target.value === 'Y')}
        className={selectClass}
      >
        <option value="N">{no}</option>
        <option value="Y">{yes}</option>
      </select>
    </Field>
  );
}

interface SmallFieldProps {
  id: string;
  label: string;
  hint?: string;
  value: string;
  onChange: (value: string) => void;
  unit: string;
  placeholder?: string;
  decimal?: boolean;
}

function UnitField({ id, label, hint, value, onChange, unit, placeholder, decimal }: SmallFieldProps) {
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
            className={`text-sm tabular-nums sm:text-right ${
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

function deductionNote(detail: DeductionDetail): string {
  if (detail.kind === '미적용(3년 미만)') return `보유 ${detail.holdingYears}년 (3년 미만은 공제 없음)`;
  if (detail.kind === '-') return '';
  const base = detail.kind === '표2' ? '1세대 1주택 공제율' : '일반 공제율';
  const parts = `보유 ${detail.holdingYears}년 ${formatPercent(detail.holdingRate)}, 거주 ${detail.residenceYears}년 ${formatPercent(detail.residenceRate)}`;
  return `${base} ${formatPercent(detail.rate)} (${parts}${detail.kind === '표2' ? '의 합' : ' 중 큰 쪽'})`;
}

function exemptionReason(heir: HeirResult, choice: ExemptionChoice): string {
  if (choice !== 'auto') return '직접 지정';
  switch (heir.autoExemption) {
    case 'Y':
      return '자동 판정';
    case 'N(다른 주택 보유)':
      return '세대에 다른 주택이 있음';
    case 'N(보유 2년 미만)':
      return '보유 2년 미만';
    case 'N(거주 2년 미만)':
      return '거주 2년 미만';
    default:
      return '';
  }
}

function judgementRows(
  heir: HeirResult,
  choice: ExemptionChoice,
  coInheritance: boolean,
  priorityFirst: boolean,
): ResultRow[] {
  const rows: ResultRow[] = [];
  if (coInheritance) rows.push({ label: '지분 구분', value: heir.shareClass });
  rows.push(
    { label: '상속주택으로서의 지위', value: SPECIAL_LABEL[heir.specialStatus] },
    {
      label: '1세대 1주택 비과세',
      value: `${heir.exemption ? '적용' : '적용하지 않음'} (${exemptionReason(heir, choice)})`,
      note: `보유 ${heir.exemptionHoldingYears}년${
        heir.residenceRequired
          ? ` · 거주요건 2년 필요, 거주 ${heir.exemptionResidenceYears}년`
          : ' · 거주요건 없음'
      }`,
    },
    {
      label: '공제율 계산에 쓰는 거주기간',
      value: `${heir.residenceYears}년`,
      note:
        heir.residenceYears !== heir.ownResidenceYears
          ? `본인 거주 ${heir.ownResidenceYears}년. 공동상속주택은 가장 오래 거주한 상속인 기준`
          : priorityFirst
            ? '상속 후 거주한 기간'
            : undefined,
    },
    { label: '다른 주택을 양도할 때 이 주택', value: TREATMENT_LABEL[heir.treatment] },
  );
  return rows;
}

function taxRows(heir: HeirResult, capLabel: string | null): ResultRow[] {
  const params = CGT_PARAMS;
  const rows: ResultRow[] = [
    {
      label: '양도가액',
      value: formatWon(heir.transferPrice),
      note: `주택 전체 양도가액 × 지분 ${formatPercent(heir.transferShare)}`,
    },
    { label: '취득가액', value: formatWon(heir.acquisitionPrice), note: '상속 당시 평가액 × 지분' },
    { label: '필요경비', value: formatWon(heir.expenses) },
    { label: '양도차익', value: formatWon(heir.gain) },
    {
      label: '과세대상 양도차익',
      value: formatWon(heir.taxableGain),
      note: heir.exemption
        ? `비과세 적용: 양도가액 중 ${formatWon(params.highPriceThreshold)} 초과분만 과세`
        : '전액 과세',
    },
    {
      label: '장기보유특별공제 (한도 적용 전)',
      value: formatWon(heir.inherited.amount),
      note: deductionNote(heir.inherited),
    },
  ];
  if (heir.addShare > 0) {
    rows.push(
      {
        label: '추가 취득 지분 양도차익',
        value: formatWon(heir.addGain),
        note: `지분 ${formatPercent(heir.addShare)} · 양도가액 ${formatWon(heir.addTransferPrice)} − 취득가액 ${formatWon(heir.addAcquisitionPrice)} − 양도비`,
      },
      { label: '추가 취득 지분 과세대상 양도차익', value: formatWon(heir.addTaxableGain) },
      {
        label: '추가 취득 지분 장기보유특별공제',
        value: formatWon(heir.added.amount),
        note: deductionNote(heir.added),
      },
    );
  }
  rows.push(
    {
      label: '장기보유특별공제액',
      value: formatWon(heir.longTermDeduction),
      note: heir.capApplied && capLabel ? `공제 한도 적용 (${capLabel})` : undefined,
    },
    { label: '양도소득금액', value: formatWon(heir.income) },
    {
      label: '양도소득 기본공제',
      value: formatWon(heir.basicDeduction),
      note: heir.expandedBasicDeduction
        ? `10년 이상 거주 1세대 1주택: ${formatWon(params.expandedBasicDeduction.amount)} × 지분`
        : undefined,
    },
    { label: '과세표준', value: formatWon(heir.taxBase) },
    {
      label: '양도소득세',
      value: formatWon(heir.incomeTax),
      note:
        heir.shortTermTax > heir.basicRateTax
          ? `단기보유 세율 ${formatPercent(
              heir.rateHoldingYears < 1
                ? params.shortTermRates.underOneYear
                : params.shortTermRates.underTwoYears,
            )} (피상속인 취득일부터 ${heir.rateHoldingYears < 1 ? '1년' : '2년'} 미만)`
          : '기본세율',
    },
    { label: '지방소득세', value: formatWon(heir.localIncomeTax), note: '양도소득세의 10%' },
    { label: '총 납부세액', value: formatWon(heir.totalTax), strong: true },
    { label: '세후 수령액', value: formatWon(heir.netCash), note: '양도가액 − 양도비 − 세금' },
  );
  return rows;
}

function GeneralSection({ general }: { general: GeneralResult }) {
  const consult = general.verdict === 'consultOtherHouses' || general.verdict === 'consultOverlap';
  const ownRequirementNote =
    general.ownRequirement === 'Y'
      ? ''
      : general.ownRequirement === 'N(보유 2년 미만)'
        ? ' · 보유 2년 미만'
        : ' · 거주 2년 미만';
  const facts: ResultRow[] = [
    {
      label: '지금 일반주택을 양도하면',
      value: `${VERDICT_LABEL[general.verdict]}${
        general.verdict === 'taxedOwnRequirement' ? ownRequirementNote : ''
      }`,
      note: consult ? '세액은 과세되는 것으로 계산했습니다.' : undefined,
      strong: true,
    },
    {
      label: '일반주택 세액',
      value: formatWon(general.generalNowTax),
      note: `보유 ${general.holdingYears}년 · 거주 ${general.residenceYears}년 · 지방소득세 포함`,
    },
    {
      label: '판정에 쓴 사실',
      value: `상속개시 당시 ${general.ownedAtInheritance ? '보유' : '미보유'}`,
      note: [
        general.acquiredBefore2013 ? '2013년 2월 14일 이전 취득' : '2013년 2월 15일 이후 취득',
        general.giftWithinTwoYears ? '상속개시 전 2년 안에 피상속인에게서 증여받음' : '',
        `상속주택: ${TREATMENT_LABEL[general.treatment]}`,
      ]
        .filter(Boolean)
        .join(' · '),
    },
  ];
  const notes = general.notes.filter((note): note is Exclude<OrderNote, 'consult'> => note !== 'consult');
  return (
    <div>
      <h2 className="text-base font-serif font-bold text-stone-900 mb-1">일반주택을 양도할 때</h2>
      <p className="text-xs text-stone-500 mb-4">{general.heirName} 세대 기준</p>
      <RowList rows={facts} />

      <h3 className="text-sm font-semibold text-stone-900 mt-7 mb-3">어느 주택을 먼저 양도하는 것이 유리한가</h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {(
          [
            ['a', '일반주택 먼저', '일반주택', '상속주택', general.orderA],
            ['b', '상속주택 먼저', '상속주택', '일반주택', general.orderB],
          ] as const
        ).map(([key, title, first, second, order]) => (
          <div key={key} className="rounded-lg border border-stone-200 p-4">
            <p className="text-sm font-semibold text-stone-900">{title}</p>
            <dl className="mt-3 space-y-2 text-sm tabular-nums">
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-stone-600">{first}</dt>
                <dd className="text-stone-800 whitespace-nowrap">{formatWon(order.first)}</dd>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-stone-600">
                  그 뒤 {second}
                  <span className="block text-xs text-stone-500">
                    {order.secondExempt ? '1주택 비과세로 계산' : '과세로 계산'}
                  </span>
                </dt>
                <dd className="text-stone-800 whitespace-nowrap">{formatWon(order.second)}</dd>
              </div>
              <div className="flex items-baseline justify-between gap-3 border-t border-stone-200 pt-2">
                <dt className="font-semibold text-stone-900">합계</dt>
                <dd
                  data-testid={`order-${key}-total`}
                  className="font-semibold text-stone-900 whitespace-nowrap"
                >
                  {formatWon(order.total)}
                </dd>
              </div>
            </dl>
          </div>
        ))}
      </div>
      <p className="mt-4 rounded-md bg-[#eef2f6] px-4 py-3 text-xs sm:text-sm text-stone-800 leading-relaxed">
        <strong data-testid="order-better">
          {general.better === 'same'
            ? '두 순서의 세액 합계가 같습니다.'
            : `${general.better === 'general' ? '일반주택' : '상속주택'}을 먼저 양도하는 쪽이 ${formatWon(general.difference)} 적습니다.`}
        </strong>{' '}
        {general.heirName} 세대의 세액만 비교했습니다. 두 번째 양도는 첫 번째 양도 뒤 1주택인
        상태로 보고, 입력한 양도일의 세율과 공제율로 계산했습니다.
      </p>
      {notes.length > 0 && (
        <ul className="mt-3 list-disc pl-5 space-y-1 text-xs sm:text-sm text-stone-700">
          {notes.map((note) => (
            <li key={note}>{ORDER_NOTE_LABEL[note]}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

interface Props {
  calculator: CalculatorMeta;
}

export default function InheritedHouseCalculator({ calculator }: Props) {
  const [form, setForm] = useState<FormState>(initialForm);
  const [touched, setTouched] = useState(false);

  const update = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setTouched(true);
    setForm((prev) => ({ ...prev, [key]: value }));
  };
  const updateHeir = <K extends keyof HeirForm>(index: number, key: K, value: HeirForm[K]) => {
    setTouched(true);
    setForm((prev) => ({
      ...prev,
      heirs: prev.heirs.map((heir, i) => (i === index ? { ...heir, [key]: value } : heir)),
    }));
  };
  const updateOther = <K extends keyof OtherHouseForm>(
    index: number,
    key: K,
    value: OtherHouseForm[K],
  ) => {
    setTouched(true);
    setForm((prev) => ({
      ...prev,
      otherHouses: prev.otherHouses.map((house, i) =>
        i === index ? { ...house, [key]: value } : house,
      ),
    }));
  };
  const addHeir = () => {
    setTouched(true);
    setForm((prev) =>
      prev.heirs.length >= INHERITED_PARAMS.maxHeirs
        ? prev
        : { ...prev, heirs: [...prev.heirs, newHeir()] },
    );
  };
  const removeHeir = (index: number) => {
    setTouched(true);
    setForm((prev) => ({
      ...prev,
      heirs: prev.heirs.filter((_, i) => i !== index),
      generalHeir: '0',
    }));
  };

  const input = useMemo(() => buildInput(form), [form]);
  const errors = useMemo(() => validateInheritedInput(input), [input]);
  const result = useMemo(
    () => (errors.length === 0 ? calculateInheritedCgt(input) : null),
    [input, errors],
  );

  const shareSum = form.heirs.reduce((acc, heir) => acc + toNumber(heir.inheritShare), 0);
  const shares = form.heirs.map((heir) => toNumber(heir.inheritShare));
  const maxShare = Math.max(0, ...shares);
  const hasTie = form.heirs.length > 1 && maxShare > 0 && shares.filter((s) => s === maxShare).length > 1;
  const anySameHousehold = form.heirs.some((heir) => heir.sameHousehold);
  const anySeparateHousehold = form.heirs.some((heir) => !heir.sameHousehold);

  const rule = result
    ? CGT_PARAMS.longTermDeductionByYear
        .filter((item) => item.fromYear <= Number(input.transferDate.slice(0, 4)))
        .slice(-1)[0]
    : null;
  const capLabel = rule && rule.cap ? `주택 1채 ${formatWon(rule.cap)} × 지분` : null;
  const activeHeirs = result ? result.heirs.filter((heir) => heir.active) : [];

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
            상속받은 주택을 양도할 때의 양도소득세를 상속인별로 계산합니다. 공동상속 지분, 상속
            당시 동일세대 여부, 거주기간에 따라 1세대 1주택 비과세와 장기보유특별공제를 판정하고,
            일반주택이 함께 있으면 어느 주택을 먼저 양도하는 것이 유리한지 비교합니다.
          </p>
          <p className="mt-3 inline-block rounded-md bg-[#eef2f6] px-3 py-1.5 text-xs font-semibold text-[#142d54]">
            {INHERITED_PARAMS.basisLabel} · 주택으로 상속받아 그대로 양도하는 경우
          </p>
        </header>

        {/* 입력 */}
        <section
          aria-label="계산 조건 입력"
          className="bg-white border border-stone-200 rounded-xl p-6 sm:p-8 shadow-sm space-y-10"
        >
          <fieldset>
            <legend className="text-sm font-semibold text-stone-900 mb-4">
              1. 양도하는 상속주택
            </legend>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <DateField
                id="transferDate"
                label="양도일"
                hint="양도 연도에 따라 공제율이 달라집니다 (2027년까지, 2028년, 2029년 이후)."
                value={form.transferDate}
                onChange={(value) => update('transferDate', value)}
              />
              <MoneyField
                id="transferPrice"
                label="양도가액 (주택 전체)"
                hint="지분이 아니라 주택 전체 금액을 입력합니다."
                value={form.transferPrice}
                onChange={(value) => update('transferPrice', value)}
              />
              <DateField
                id="inheritDate"
                label="상속개시일"
                hint="피상속인이 돌아가신 날"
                value={form.inheritDate}
                onChange={(value) => update('inheritDate', value)}
              />
              <DateField
                id="decedentAcquisitionDate"
                label="피상속인이 이 주택을 취득한 날"
                value={form.decedentAcquisitionDate}
                onChange={(value) => update('decedentAcquisitionDate', value)}
              />
              <MoneyField
                id="inheritValue"
                label="상속 당시 평가액 (주택 전체)"
                hint="양도세의 취득가액이 됩니다. 세무서 결정가액이 있으면 그 금액."
                value={form.inheritValue}
                onChange={(value) => update('inheritValue', value)}
              />
              <Field id="form" label="상속개시 당시 형태">
                <select
                  id="form"
                  value={form.form}
                  onChange={(event) => update('form', event.target.value as InheritedForm)}
                  className={selectClass}
                >
                  <option value="house">주택</option>
                  <option value="right">조합원입주권·분양권</option>
                  <option value="onePlusOne">1+1 재건축</option>
                </select>
              </Field>
              <MoneyField
                id="acquisitionExpenses"
                label="상속 취득 관련 필요경비 (주택 전체)"
                hint="상속 취득세, 등기비용, 자본적 지출. 지분율로 나눕니다."
                value={form.acquisitionExpenses}
                onChange={(value) => update('acquisitionExpenses', value)}
              />
              <MoneyField
                id="transferExpenses"
                label="양도비 (주택 전체)"
                hint="중개수수료, 신고서 작성비용 등. 지분율로 나눕니다."
                value={form.transferExpenses}
                onChange={(value) => update('transferExpenses', value)}
              />
              <YesNo
                id="adjustedAtInheritance"
                label="상속개시일 당시 조정대상지역이었나요?"
                hint="별도세대 상속인의 거주요건(2년) 판단에 씁니다."
                value={form.adjustedAtInheritance}
                onChange={(value) => update('adjustedAtInheritance', value)}
              />
              <YesNo
                id="adjustedAtDecedentAcquisition"
                label="피상속인 취득 당시 조정대상지역이었나요?"
                hint="동일세대 상속인의 거주요건 판단에 씁니다. 2017년 8월 3일 이후 취득분만 해당."
                value={form.adjustedAtDecedentAcquisition}
                onChange={(value) => update('adjustedAtDecedentAcquisition', value)}
              />
              <YesNo
                id="relatedParty"
                label="특수관계인에게 양도하나요?"
                hint="특수관계인에게 양도하면 기본공제 2,500만 원 대상에서 빠집니다."
                value={form.relatedParty}
                onChange={(value) => update('relatedParty', value)}
              />
            </div>
          </fieldset>

          <fieldset>
            <legend className="text-sm font-semibold text-stone-900 mb-3">
              2. 피상속인이 상속 당시 주택을 2채 이상 보유했나요?
            </legend>
            <ChoiceGroup
              name="multipleDecedentHouses"
              columns={2}
              options={[
                { value: false, title: '이 주택 1채뿐', desc: '이 주택이 선순위 상속주택' },
                { value: true, title: '2채 이상', desc: '선순위 상속주택인지 판정' },
              ]}
              value={form.multipleDecedentHouses}
              onChange={(value) => update('multipleDecedentHouses', value)}
            />
            {form.multipleDecedentHouses && (
              <div className="mt-5 space-y-5">
                <p className="text-xs sm:text-sm text-stone-600 leading-relaxed">
                  피상속인의 보유기간, 거주기간, 상속 당시 거주 여부, 기준시가 순서로 비교합니다.
                </p>
                <div className="rounded-lg border border-stone-200 p-4">
                  <p className="text-xs font-semibold text-stone-600 mb-3">양도하는 주택</p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <UnitField
                      id="mainResidenceYears"
                      label="피상속인 거주연수"
                      unit="년"
                      value={form.mainResidenceYears}
                      onChange={(value) => update('mainResidenceYears', value)}
                    />
                    <YesNo
                      id="mainLivedAtDeath"
                      label="상속 당시 피상속인 거주"
                      value={form.mainLivedAtDeath}
                      onChange={(value) => update('mainLivedAtDeath', value)}
                    />
                    <MoneyField
                      id="mainStandardPrice"
                      label="기준시가"
                      value={form.mainStandardPrice}
                      onChange={(value) => update('mainStandardPrice', value)}
                    />
                  </div>
                </div>
                {form.otherHouses.map((house, index) => (
                  <div key={index} className="rounded-lg border border-stone-200 p-4">
                    <p className="text-xs font-semibold text-stone-600 mb-3">
                      피상속인의 다른 주택 {index + 1}
                      {index === 1 && ' (없으면 비워 둠)'}
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <DateField
                        id={`otherAcq${index}`}
                        label="피상속인 취득일"
                        value={house.acquisitionDate}
                        onChange={(value) => updateOther(index, 'acquisitionDate', value)}
                      />
                      <UnitField
                        id={`otherRes${index}`}
                        label="피상속인 거주연수"
                        unit="년"
                        value={house.residenceYears}
                        onChange={(value) => updateOther(index, 'residenceYears', value)}
                      />
                      <YesNo
                        id={`otherLived${index}`}
                        label="상속 당시 피상속인 거주"
                        value={house.livedAtDeath}
                        onChange={(value) => updateOther(index, 'livedAtDeath', value)}
                      />
                      <MoneyField
                        id={`otherPrice${index}`}
                        label="기준시가"
                        value={house.standardPrice}
                        onChange={(value) => updateOther(index, 'standardPrice', value)}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </fieldset>

          <fieldset>
            <legend className="text-sm font-semibold text-stone-900 mb-1">3. 상속인</legend>
            <p className="text-xs sm:text-sm text-stone-600 leading-relaxed mb-4">
              이 주택을 상속받은 사람을 모두 입력합니다. 최대지분자 판정에 필요하므로 지분율은
              빠짐없이 넣어 주세요.
              {form.heirs.length > 1 && (
                <span
                  className={`ml-1 font-semibold ${
                    Math.abs(shareSum - 100) < 0.01 ? 'text-[#142d54]' : 'text-red-700'
                  }`}
                >
                  현재 지분율 합계 {shareSum}%
                </span>
              )}
            </p>
            <div className="space-y-5">
              {form.heirs.map((heir, index) => {
                const id = (name: string) => `heir${index}-${name}`;
                return (
                  <div key={index} className="rounded-lg border border-stone-200 p-4 sm:p-5">
                    <div className="flex items-center justify-between mb-4">
                      <p className="text-sm font-semibold text-stone-900">
                        상속인 {index + 1}
                        {heir.name.trim() && (
                          <span className="ml-2 font-normal text-stone-600">{heir.name}</span>
                        )}
                      </p>
                      {form.heirs.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeHeir(index)}
                          className="inline-flex items-center gap-1 text-xs text-stone-500 hover:text-stone-900"
                        >
                          <X className="h-3.5 w-3.5" />
                          삭제
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <Field id={id('name')} label="이름 또는 관계">
                        <input
                          id={id('name')}
                          type="text"
                          autoComplete="off"
                          placeholder="예: 배우자, 자녀1"
                          value={heir.name}
                          onChange={(event) => updateHeir(index, 'name', event.target.value)}
                          className={inputClass}
                        />
                      </Field>
                      <UnitField
                        id={id('inheritShare')}
                        label="상속개시 당시 지분율"
                        unit="%"
                        decimal
                        value={heir.inheritShare}
                        onChange={(value) => updateHeir(index, 'inheritShare', value)}
                      />
                      <YesNo
                        id={id('sameHousehold')}
                        label="상속개시 당시 피상속인과 같은 세대였나요?"
                        hint="주민등록이 아니라 실제 생계를 같이했는지로 봅니다."
                        yes="동일세대"
                        no="별도세대"
                        value={heir.sameHousehold}
                        onChange={(value) => updateHeir(index, 'sameHousehold', value)}
                      />
                      <UnitField
                        id={id('otherHouses')}
                        label="양도일 현재 세대의 다른 주택 수"
                        hint="이 주택은 빼고, 조합원입주권·분양권은 포함합니다."
                        unit="채"
                        value={heir.otherHouses}
                        onChange={(value) => updateHeir(index, 'otherHouses', value)}
                      />
                      <DateField
                        id={id('residenceStart')}
                        label="상속 후 이 주택 거주 시작일"
                        hint="거주하지 않았으면 비워 둡니다. 상속개시일 전부터 살았으면 그 날짜를 넣어도 됩니다."
                        value={heir.residenceStart}
                        onChange={(value) => updateHeir(index, 'residenceStart', value)}
                      />
                      {heir.residenceStart && (
                        <DateField
                          id={id('residenceEnd')}
                          label="거주 종료일"
                          hint="비워 두면 양도일까지 거주한 것으로 봅니다."
                          value={heir.residenceEnd}
                          onChange={(value) => updateHeir(index, 'residenceEnd', value)}
                        />
                      )}
                      {heir.sameHousehold && (
                        <UnitField
                          id={id('priorCohabitYears')}
                          label="상속 전 피상속인과 함께 거주한 연수"
                          hint="비과세 거주요건(2년)을 따질 때 더합니다."
                          unit="년"
                          value={heir.priorCohabitYears}
                          onChange={(value) => updateHeir(index, 'priorCohabitYears', value)}
                        />
                      )}
                      {hasTie && toNumber(heir.inheritShare) === maxShare && (
                        <YesNo
                          id={id('tieOwner')}
                          label="최대지분이 같은 상속인 중 소유자인가요?"
                          hint="이 주택에 거주하는 사람, 그다음 최연장자 순으로 1명만 '예'."
                          value={heir.tieOwner}
                          onChange={(value) => updateHeir(index, 'tieOwner', value)}
                        />
                      )}
                      <Field
                        id={id('exemption')}
                        label="1세대 1주택 비과세 적용"
                        hint="자동 판정이 맞지 않을 때만 직접 지정합니다."
                      >
                        <select
                          id={id('exemption')}
                          value={heir.exemption}
                          onChange={(event) =>
                            updateHeir(index, 'exemption', event.target.value as ExemptionChoice)
                          }
                          className={selectClass}
                        >
                          <option value="auto">자동 판정</option>
                          <option value="Y">적용</option>
                          <option value="N">적용하지 않음</option>
                        </select>
                      </Field>
                    </div>

                    <details className="mt-5 group">
                      <summary className="cursor-pointer text-xs sm:text-sm font-semibold text-[#142d54]">
                        추가 항목 (해당할 때만)
                      </summary>
                      <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <UnitField
                          id={id('transferShare')}
                          label="이번에 양도하는 상속 지분율"
                          hint="비워 두면 상속 지분 전부를 양도하는 것으로 봅니다."
                          unit="%"
                          decimal
                          placeholder={heir.inheritShare || '0'}
                          value={heir.transferShare}
                          onChange={(value) => updateHeir(index, 'transferShare', value)}
                        />
                        {heir.sameHousehold && (
                          <YesNo
                            id={id('cohabitException')}
                            label="동거봉양 합가 예외에 해당하나요?"
                            hint="합가일 현재 직계존속 60세 이상, 합가 전부터 보유한 1주택"
                            value={heir.cohabitException}
                            onChange={(value) => updateHeir(index, 'cohabitException', value)}
                          />
                        )}
                        <YesNo
                          id={id('multiMinority')}
                          label="공동상속주택 소수지분을 2개 이상 보유하나요?"
                          hint="다른 피상속인에게서 받은 소수지분 포함"
                          value={heir.multiMinority}
                          onChange={(value) => updateHeir(index, 'multiMinority', value)}
                        />
                        <YesNo
                          id={id('otherSpecial')}
                          label="세대에 다른 특례주택이 있나요?"
                          hint="장기임대주택, 농어촌주택, 감면주택 등"
                          value={heir.otherSpecial}
                          onChange={(value) => updateHeir(index, 'otherSpecial', value)}
                        />
                        <MoneyField
                          id={id('usedBasicDeduction')}
                          label="올해 이미 쓴 양도소득 기본공제"
                          hint="같은 해 다른 양도에서 쓴 금액"
                          value={heir.usedBasicDeduction}
                          onChange={(value) => updateHeir(index, 'usedBasicDeduction', value)}
                        />
                        <MoneyField
                          id={id('extraExpenses')}
                          label="개인별 추가 필요경비"
                          hint="이 상속인만 부담한 비용"
                          value={heir.extraExpenses}
                          onChange={(value) => updateHeir(index, 'extraExpenses', value)}
                        />
                      </div>
                      <p className="mt-5 text-xs font-semibold text-stone-600">
                        상속 외 원인으로 추가 취득한 지분
                      </p>
                      <p className="mt-1 text-xs text-stone-500 leading-relaxed">
                        다른 상속인에게서 매매나 증여로 받은 지분이 있을 때만 입력합니다.
                      </p>
                      <div className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <UnitField
                          id={id('addShare')}
                          label="추가 취득 지분율"
                          unit="%"
                          decimal
                          value={heir.addShare}
                          onChange={(value) => updateHeir(index, 'addShare', value)}
                        />
                        <DateField
                          id={id('addDate')}
                          label="추가 취득일"
                          value={heir.addDate}
                          onChange={(value) => updateHeir(index, 'addDate', value)}
                        />
                        <MoneyField
                          id={id('addPrice')}
                          label="추가 취득가액"
                          hint="그 지분 전체 금액. 부대비용 포함."
                          value={heir.addPrice}
                          onChange={(value) => updateHeir(index, 'addPrice', value)}
                        />
                      </div>
                    </details>
                  </div>
                );
              })}
            </div>
            {form.heirs.length < INHERITED_PARAMS.maxHeirs && (
              <button
                type="button"
                onClick={addHeir}
                className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 border border-stone-300 bg-white text-stone-800 text-xs sm:text-sm font-semibold rounded-lg hover:bg-stone-100 transition-colors"
              >
                <Plus className="h-4 w-4" />
                상속인 추가
              </button>
            )}
            {(anySameHousehold || anySeparateHousehold) && form.heirs.length > 1 && (
              <p className="mt-3 text-xs text-stone-500 leading-relaxed">
                상속인별 결과는 각자의 세대와 지분을 기준으로 따로 계산됩니다.
              </p>
            )}
          </fieldset>

          <fieldset>
            <legend className="text-sm font-semibold text-stone-900 mb-3">
              4. 상속주택 외에 세대가 보유한 일반주택이 있나요?
            </legend>
            <ChoiceGroup
              name="hasGeneral"
              columns={2}
              options={[
                { value: false, title: '없음 또는 비교하지 않음' },
                {
                  value: true,
                  title: '있음',
                  desc: '일반주택 비과세 판정과 양도 순서 비교',
                },
              ]}
              value={form.hasGeneral}
              onChange={(value) => update('hasGeneral', value)}
            />
            {form.hasGeneral && (
              <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-5">
                {form.heirs.length > 1 && (
                  <Field
                    id="generalHeir"
                    label="일반주택을 보유한 세대의 상속인"
                    hint="이 사람의 상속주택 지위로 특례를 판정합니다."
                  >
                    <select
                      id="generalHeir"
                      value={form.generalHeir}
                      onChange={(event) => update('generalHeir', event.target.value)}
                      className={selectClass}
                    >
                      {form.heirs.map((heir, index) => (
                        <option key={index} value={String(index)}>
                          {heirDisplayName(heir, index)}
                        </option>
                      ))}
                    </select>
                  </Field>
                )}
                <DateField
                  id="generalTransferDate"
                  label="일반주택 양도일"
                  value={form.generalTransferDate}
                  onChange={(value) => update('generalTransferDate', value)}
                />
                <MoneyField
                  id="generalTransferPrice"
                  label="일반주택 양도가액 (주택 전체)"
                  value={form.generalTransferPrice}
                  onChange={(value) => update('generalTransferPrice', value)}
                />
                <DateField
                  id="generalAcquisitionDate"
                  label="일반주택 취득일"
                  hint="상속개시 당시 보유했는지, 2013년 2월 14일 이전 취득인지 자동으로 따집니다."
                  value={form.generalAcquisitionDate}
                  onChange={(value) => update('generalAcquisitionDate', value)}
                />
                <MoneyField
                  id="generalAcquisitionPrice"
                  label="일반주택 취득가액 (주택 전체)"
                  value={form.generalAcquisitionPrice}
                  onChange={(value) => update('generalAcquisitionPrice', value)}
                />
                <MoneyField
                  id="generalExpenses"
                  label="일반주택 필요경비 (주택 전체)"
                  hint="취득 부대비용, 자본적 지출, 양도비"
                  value={form.generalExpenses}
                  onChange={(value) => update('generalExpenses', value)}
                />
                <YesNo
                  id="generalGift"
                  label="피상속인에게서 증여받은 주택인가요?"
                  value={form.generalGift}
                  onChange={(value) => update('generalGift', value)}
                />
                <YesNo
                  id="generalAdjusted"
                  label="일반주택 취득 당시 조정대상지역이었나요?"
                  hint="조정대상지역이었으면 거주 2년이 필요합니다."
                  value={form.generalAdjusted}
                  onChange={(value) => update('generalAdjusted', value)}
                />
                <UnitField
                  id="generalOtherHouses"
                  label="세대의 그 밖의 주택 수"
                  hint="상속주택과 이 일반주택을 뺀 나머지. 입주권·분양권 포함."
                  unit="채"
                  value={form.generalOtherHouses}
                  onChange={(value) => update('generalOtherHouses', value)}
                />
                <UnitField
                  id="generalShareSelf"
                  label="일반주택 지분율: 상속인 본인"
                  unit="%"
                  decimal
                  value={form.generalShareSelf}
                  onChange={(value) => update('generalShareSelf', value)}
                />
                <UnitField
                  id="generalShareSpouse"
                  label="일반주택 지분율: 배우자"
                  hint="본인과 배우자 합계 100%"
                  unit="%"
                  decimal
                  value={form.generalShareSpouse}
                  onChange={(value) => update('generalShareSpouse', value)}
                />
                <DateField
                  id="generalResidenceStart"
                  label="세대의 일반주택 거주 시작일"
                  hint="거주하지 않았으면 비워 둡니다."
                  value={form.generalResidenceStart}
                  onChange={(value) => update('generalResidenceStart', value)}
                />
                {form.generalResidenceStart && (
                  <DateField
                    id="generalResidenceEnd"
                    label="세대의 일반주택 거주 종료일"
                    hint="비워 두면 양도일까지 거주한 것으로 봅니다."
                    value={form.generalResidenceEnd}
                    onChange={(value) => update('generalResidenceEnd', value)}
                  />
                )}
              </div>
            )}
          </fieldset>

          <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-stone-200">
            <button
              type="button"
              onClick={() => {
                setTouched(false);
                setForm(initialForm());
              }}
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
                  {result.coInheritance ? `공동상속 ${activeHeirs.length}명` : '단독상속'} ·{' '}
                  {result.priority === '후순위' ? '선순위 상속주택 아님' : '선순위 상속주택'} ·{' '}
                  {input.transferDate.slice(0, 4)}년 양도
                </p>
                <p className="mt-3 text-sm text-stone-200">
                  {activeHeirs.length > 1 ? '상속인 전체 납부세액 합계' : '총 납부세액'}
                </p>
                <p
                  data-testid="total-tax"
                  className="mt-1 text-3xl sm:text-4xl font-serif font-bold tabular-nums"
                >
                  {formatWon(result.totals.totalTax)}
                </p>
                <p className="mt-4 text-sm text-stone-100 tabular-nums">
                  양도소득세 {formatWon(result.totals.incomeTax)} · 지방소득세{' '}
                  {formatWon(result.totals.localIncomeTax)}
                </p>
                <p className="mt-1 text-sm text-stone-100">
                  예정신고·납부기한 {formatDate(result.filingDeadline)}
                </p>
              </div>

              <div className="px-6 sm:px-8 py-6 space-y-10">
                {activeHeirs.map((heir) => {
                  const choice = input.heirs[heir.index].exemption;
                  return (
                    <div key={heir.index} data-testid={`heir-${heir.index}`}>
                      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
                        <h2 className="text-base font-serif font-bold text-stone-900">
                          {heir.name}
                          <span className="ml-2 text-xs font-sans font-normal text-stone-500">
                            양도 지분 {formatPercent(heir.transferShare + heir.addShare)}
                          </span>
                        </h2>
                        <p
                          data-testid={`heir-${heir.index}-tax`}
                          className="text-base font-semibold text-stone-900 tabular-nums"
                        >
                          {formatWon(heir.totalTax)}
                        </p>
                      </div>
                      <RowList
                        rows={judgementRows(
                          heir,
                          choice,
                          result.coInheritance,
                          result.priority !== '후순위',
                        )}
                      />
                      {heir.notes.length > 0 && (
                        <ul className="mt-3 rounded-md bg-amber-50 border border-amber-200 px-4 py-3 space-y-1 text-xs sm:text-sm text-stone-800">
                          {heir.notes.map((note) => (
                            <li key={note}>{HEIR_NOTE_LABEL[note]}</li>
                          ))}
                        </ul>
                      )}
                      <details className="mt-4" open={activeHeirs.length === 1}>
                        <summary className="cursor-pointer text-xs sm:text-sm font-semibold text-[#142d54]">
                          세액 계산 과정
                        </summary>
                        <div className="mt-3">
                          <RowList rows={taxRows(heir, capLabel)} />
                        </div>
                      </details>
                    </div>
                  );
                })}

                {result.general && <GeneralSection general={result.general} />}
              </div>

              <div className="px-6 sm:px-8 py-6 bg-stone-50 border-t border-stone-200">
                <p className="text-sm font-semibold text-stone-900">
                  상속주택은 사실관계에 따라 결과가 크게 달라집니다.
                </p>
                <p className="mt-1.5 text-xs sm:text-sm text-stone-600 leading-relaxed">
                  이 결과는 입력한 값과 아래 유의사항에 따른 참고용 계산이며, 세무 자문을 대신하지
                  않습니다. 양도 전에 상담을 받아 보시기 바랍니다.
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
          <h2>유의사항</h2>
          <ul>
            <li>
              {INHERITED_PARAMS.basisLabel}으로 계산했습니다. 2028년 이후 양도분의 공제율과 2027년
              이후 양도분의 기본공제 2,500만 원은 시행령 내용에 따라 달라질 수 있습니다.
            </li>
            <li>
              주택 상태로 상속받아 그대로 양도하는 경우만 계산합니다. 조합원입주권·분양권으로
              상속받았거나 상속 후 재건축된 경우, 세대에 다른 특례주택이 있는 경우, 다른 주택이
              2채 이상인 경우는 상담이 필요합니다.
            </li>
            <li>
              다주택 중과세율은 적용하지 않습니다. 단기보유 세율(1년 미만 70%, 2년 미만 60%)만
              적용하며, 보유기간은 피상속인이 취득한 날부터 계산합니다.
            </li>
            <li>
              상속개시 당시 동일세대였던 상속인의 비과세 보유기간은 피상속인이 취득한 날부터
              계산합니다. 동일세대가 된 날이 그보다 늦으면 비과세 적용을 직접 지정해 주세요.
            </li>
            <li>
              장기보유특별공제의 보유기간과 거주기간은 상속개시일부터 계산합니다. 별도세대
              상속인들이 공동으로 상속받은 선순위 상속주택은 가장 오래 거주한 상속인의 거주기간을
              기준으로 했습니다.
            </li>
            <li>
              기본공제 2,500만 원의 거주 10년 요건은 상속 후 거주기간으로 따졌고, 공동소유는
              지분율로 나누었습니다.
            </li>
            <li>
              추가 취득 지분은 그 취득일부터 보유·거주기간을 계산합니다. 증여받은 지분의
              이월과세와 동일세대원 간 매매의 보유기간 통산은 반영하지 않습니다.
            </li>
            <li>
              양도 순서 비교는 같은 해에 두 채를 양도할 때의 과세표준 합산과 기본공제 중복을
              반영하지 않습니다.
            </li>
            <li>상속세, 취득세 등 양도소득세 외의 세금은 포함하지 않습니다.</li>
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
