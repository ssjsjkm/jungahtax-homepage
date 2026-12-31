import React, { useMemo, useState } from 'react';
import { CalculatorMeta } from '../data/calculators';
import { GIFT_TAX_PARAMS } from '../data/giftTaxParams';
import {
  AssetKind,
  calculateTransfer,
  EMPTY_TRANSFER_INPUT,
  houseBaseRate,
  houseHeavyRate,
  MethodResult,
  RELATIONS,
  ReliefKey,
  TransferInput,
} from '../lib/giftTransfer';
import {
  CalcHeader,
  ConsultFooter,
  Designer,
  EmptyOrErrors,
  formatKoreanDate,
  formatRate,
  NoteBox,
  ReflectList,
  ReflectRow,
  ResetBar,
  ResultRow,
  RowList,
  SelectField,
  UnitField,
  YesNoCard,
} from './calcUi';
import { ChoiceGroup, DateField, formatWon, MoneyField, toNumber } from './ReconstructionCgtCalculator';

type Mode = 'sale' | 'familySale' | 'gift' | 'burdened' | 'inherit';

interface FormState {
  mode: Mode;
  asset: Exclude<AssetKind, 'cash'>;
  baseDate: string;
  relation: string;
  price: string;
  marketPrice: string;
  standardPrice: string;
  debt: string;
  proof: boolean;
  small: boolean;
  adjustedArea: boolean;
  houseCount: string;
  temporaryTwoHouses: boolean;
  previousHouseAdjusted: boolean;
  heavyExcluded: boolean;
  giverOneHouse: boolean;
  heirNoHouse: boolean;
  minor: boolean;
  firstHomeNeverOwned: boolean;
  firstHomeLiving: boolean;
  firstHomeSmall: boolean;
  hasBirth: boolean;
  birthDate: string;
  birthOneHouse: boolean;
  depopulationArea: boolean;
  depopulationEligible: boolean;
  depopulationOutsideCapital: boolean;
  ordinanceRate: string;
}

const INITIAL_FORM: FormState = {
  mode: 'sale',
  asset: 'house',
  baseDate: '',
  relation: '아버지',
  price: '',
  marketPrice: '',
  standardPrice: '',
  debt: '',
  proof: true,
  small: true,
  adjustedArea: false,
  houseCount: '1',
  temporaryTwoHouses: false,
  previousHouseAdjusted: false,
  heavyExcluded: false,
  giverOneHouse: false,
  heirNoHouse: false,
  minor: false,
  firstHomeNeverOwned: false,
  firstHomeLiving: false,
  firstHomeSmall: false,
  hasBirth: false,
  birthDate: '',
  birthOneHouse: false,
  depopulationArea: false,
  depopulationEligible: false,
  depopulationOutsideCapital: false,
  ordinanceRate: '',
};

const MODE_LABEL: Record<Mode, string> = {
  sale: '매매',
  familySale: '가족 간 매매',
  gift: '증여',
  burdened: '부담부증여',
  inherit: '상속',
};

const RELIEF_LABEL: Record<ReliefKey, string> = {
  firstHome: '생애최초 주택 구입',
  birth: '출산·양육 주택 구입',
  depopulation: '인구감소지역 주택 구입',
};

function buildInput(form: FormState): TransferInput {
  const family = form.mode !== 'sale' && form.mode !== 'inherit';
  const market = form.mode === 'sale' ? toNumber(form.price) : toNumber(form.marketPrice);
  return {
    ...EMPTY_TRANSFER_INPUT,
    baseDate: form.baseDate,
    relation: family ? form.relation : '타인',
    minor: form.minor,
    asset: form.asset,
    marketPrice: market,
    standardPrice: toNumber(form.standardPrice),
    debt: form.mode === 'burdened' ? toNumber(form.debt) : 0,
    salePrice: form.mode === 'familySale' ? toNumber(form.price) : market,
    proof: form.proof,
    adjustedArea: form.adjustedArea,
    small: form.small,
    houseCount: Math.max(1, toNumber(form.houseCount)),
    temporaryTwoHouses: form.temporaryTwoHouses,
    previousHouseAdjusted: form.previousHouseAdjusted,
    heavyExcluded: form.heavyExcluded,
    giverOneHouse: form.giverOneHouse,
    firstHomeNeverOwned: form.firstHomeNeverOwned,
    firstHomeLiving: form.firstHomeLiving,
    firstHomeSmall: form.firstHomeSmall,
    birthDate: form.hasBirth ? form.birthDate : '',
    birthOneHouse: form.hasBirth && form.birthOneHouse,
    depopulationArea: form.depopulationArea,
    depopulationEligible: form.depopulationArea && form.depopulationEligible,
    depopulationOutsideCapital: form.depopulationArea && form.depopulationOutsideCapital,
    ordinanceRate: form.depopulationArea ? Math.min(25, toNumber(form.ordinanceRate)) / 100 : 0,
    heirNoHouse: form.heirNoHouse,
  };
}

function validate(form: FormState): string[] {
  const errors: string[] = [];
  if (form.mode === 'inherit') {
    if (!(toNumber(form.standardPrice) > 0)) errors.push('시가표준액(공시가격)을 입력해 주세요.');
    return errors;
  }
  if (!form.baseDate) errors.push(form.mode === 'gift' || form.mode === 'burdened' ? '증여일을 입력해 주세요.' : '취득일(잔금일)을 입력해 주세요.');
  if (form.mode === 'sale' && !(toNumber(form.price) > 0)) errors.push('매매대금을 입력해 주세요.');
  if (form.mode !== 'sale' && !(toNumber(form.marketPrice) > 0)) errors.push('시가를 입력해 주세요.');
  if (form.mode === 'familySale' && !(toNumber(form.price) > 0)) errors.push('실제 매매대금을 입력해 주세요.');
  if (form.mode === 'burdened' && !(toNumber(form.debt) > 0)) errors.push('인수하는 채무를 입력해 주세요.');
  if (form.hasBirth && !form.birthDate) errors.push('자녀 출생일을 입력해 주세요.');
  return errors;
}

function paidRateReason(input: TransferInput, m: MethodResult, basis: number): string {
  if (input.asset === 'farmland') return '농지 매매 3%';
  if (input.asset !== 'house') return '주택 외 부동산 매매 4%';
  const heavy = houseHeavyRate(input);
  if (heavy > 0) {
    return `${input.adjustedArea ? '조정대상지역' : '조정대상지역 외'} ${input.houseCount}주택: 중과세율 ${formatRate(heavy)}`;
  }
  const base = houseBaseRate(basis);
  const band =
    basis <= GIFT_TAX_PARAMS.acquisition.houseLowCap
      ? '6억 원 이하 1%'
      : basis <= GIFT_TAX_PARAMS.acquisition.houseHighFloor
        ? `6억~9억 원 구간 ${formatRate(base)}`
        : '9억 원 초과 3%';
  const why =
    input.houseCount >= 2
      ? input.heavyExcluded
        ? ' (중과 제외 주택)'
        : input.temporaryTwoHouses && input.houseCount === 2
          ? ' (일시적 2주택)'
          : ' (중과 대상 주택 수 아님)'
      : '';
  return `주택 기본세율: ${band}${why}${m.method === 'burdened' ? '. 주택 전체 가액으로 구간 판정' : ''}`;
}

function giftRateReason(input: TransferInput, m: MethodResult, closeFamily: boolean): string {
  const a = GIFT_TAX_PARAMS.acquisition;
  if (input.asset !== 'house') return '증여 3.5%';
  if (m.giftRate === a.heavyRate12) return '조정대상지역의 공시가격 3억 원 이상 주택 증여: 12%';
  if (input.adjustedArea && input.standardPrice >= a.giftHeavyStandardPrice && input.giverOneHouse && closeFamily)
    return '증여 3.5% (1세대 1주택자가 배우자·직계존비속에게 증여: 중과 제외)';
  if (input.adjustedArea) return '증여 3.5% (공시가격 3억 원 미만: 중과 제외)';
  return '증여 3.5% (조정대상지역이 아님)';
}

interface Props {
  calculator: CalculatorMeta;
}

export default function AcquisitionTaxCalculator({ calculator }: Props) {
  const [form, setForm] = useState<FormState>(INITIAL_FORM);
  const [touched, setTouched] = useState(false);
  const update = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setTouched(true);
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const input = useMemo(() => buildInput(form), [form]);
  const errors = useMemo(() => validate(form), [form]);
  const result = useMemo(() => (errors.length === 0 ? calculateTransfer(input) : null), [input, errors]);

  const { mode } = form;
  const isHouse = form.asset === 'house';
  const isSale = mode === 'sale' || mode === 'familySale';
  const family = mode === 'familySale' || mode === 'gift' || mode === 'burdened';
  const hasPaidPart = isSale || mode === 'burdened';
  const hasGiftPart = mode === 'gift' || mode === 'burdened' || mode === 'familySale';
  const houseCount = Math.max(1, toNumber(form.houseCount));

  const m: MethodResult | null = result
    ? mode === 'gift'
      ? result.gift
      : mode === 'burdened'
        ? result.burdened
        : result.sale
    : null;
  const total = result ? (mode === 'inherit' ? result.inheritAcquisitionTax : (m as MethodResult).acquisitionTotal) : 0;

  const rows: ResultRow[] = [];
  const reliefRows: ReflectRow[] = [];
  const notes: string[] = [];
  if (result && m && mode !== 'inherit') {
    if (m.paidBase > 0) {
      rows.push({
        label: '유상 취득분',
        value: formatWon(m.paidBase * m.paidRate),
        note: `과세표준 ${formatWon(m.paidBase)} × ${formatRate(m.paidRate)} · ${paidRateReason(input, m, mode === 'burdened' ? input.marketPrice : m.paidBase)}`,
      });
    }
    if (m.giftBase > 0) {
      rows.push({
        label: '무상 취득분 (증여)',
        value: formatWon(m.giftBase * m.giftRate),
        note: `과세표준 ${formatWon(m.giftBase)} × ${formatRate(m.giftRate)} · ${giftRateReason(input, m, result.closeFamily)}`,
      });
    }
    rows.push(
      { label: '취득세', value: formatWon(m.acquisitionTax) },
      {
        label: '지방교육세·농어촌특별세',
        value: formatWon(m.surtax),
        note: isHouse && form.small ? '전용 85㎡ 이하 주택은 농어촌특별세가 없습니다.' : undefined,
      },
    );
    if (m.reliefAmount > 0 && m.reliefApplied) {
      rows.push({
        label: `감면: ${RELIEF_LABEL[m.reliefApplied]}`,
        value: `− ${formatWon(m.reliefAmount)}`,
      });
    }
    if (m.firstHomeHeavyAdjust > 0) {
      rows.push({
        label: '생애최초 감면 적용에 따른 중과 제외',
        value: `− ${formatWon(m.firstHomeHeavyAdjust)}`,
        note: '생애최초 감면을 받으면 중과세율을 적용하지 않습니다.',
      });
    }
    rows.push({ label: '납부할 취득세 합계', value: formatWon(m.acquisitionTotal), strong: true });

    if (isSale && isHouse) {
      for (const relief of m.reliefs) {
        const eligible = relief.reasons.length === 0;
        reliefRows.push({
          key: relief.key,
          label: RELIEF_LABEL[relief.key],
          applied: relief.applied ? `− ${formatWon(relief.amount)}` : formatWon(0),
          status: relief.applied ? '적용' : eligible ? '요건 충족 (더 큰 감면을 적용)' : '적용 안 됨',
          tone: relief.applied ? 'in' : eligible ? 'warn' : 'out',
          reason: eligible
            ? relief.applied
              ? undefined
              : `요건은 충족하지만 감면액 ${formatWon(relief.amount)}이 더 작아 적용하지 않았습니다.`
            : relief.reasons.join(' · '),
        });
      }
    }

    // 가족 간 거래 판정
    if (mode === 'familySale') {
      if (result.closeFamily && !form.proof)
        notes.push('대금을 지급한 사실을 증빙하지 못하면 배우자·직계존비속 간 매매는 전부 증여로 봅니다. 증여 취득세율로 계산했습니다.');
      else if (result.closeFamily && m.paidBase === 0)
        notes.push('매매대금이 시가보다 30%(또는 3억 원) 이상 낮아 취득세는 전부 증여로 계산했습니다.');
      else if (result.notes.includes('saleUnfair'))
        notes.push('매매대금과 시가의 차이가 5%(또는 3억 원) 이상이어서 과세표준을 시가로 계산했습니다.');
      if (m.giftPart > 0)
        notes.push('시가보다 싸게 사서 증여세가 따로 나올 수 있습니다. 증여세 계산기의 "넘기는 방식 비교"에서 확인해 보세요.');
    }
    if (mode === 'burdened') {
      if (result.closeFamily && !form.proof)
        notes.push('채무를 인수한 사실을 증빙하지 못하면 배우자·직계존비속 간에는 전부 증여로 봅니다. 증여 취득세율로 계산했습니다.');
      else if (result.closeFamily)
        notes.push('배우자·직계존비속 간 부담부증여는 채무 인수를 객관적으로 증명해야 채무 부분이 유상 취득으로 인정됩니다.');
    }
    if (m.reliefs.filter((item) => item.amount > 0).length > 1)
      notes.push('감면이 여러 개에 해당하면 가장 큰 것 하나만 적용했습니다.');
    if (m.reliefAmount > 0)
      notes.push('감면받은 취득세에는 농어촌특별세가 과세될 수 있습니다. 이 계산기는 반영하지 않았습니다.');
    if (result.temporaryDeadline && houseCount === 2)
      notes.push(`일시적 2주택: 종전 주택을 ${formatKoreanDate(result.temporaryDeadline)}까지 처분해야 기본세율이 유지됩니다.`);
  }
  if (result && mode === 'inherit') {
    const a = GIFT_TAX_PARAMS.acquisition;
    const rateNote =
      form.asset === 'farmland'
        ? '농지 상속: 합계 2.56%'
        : isHouse && form.heirNoHouse
          ? '무주택 가구가 상속받는 1주택: 0.8% + 지방교육세 0.16%'
          : `상속 2.8% + 지방교육세 0.16%${isHouse && form.small ? '' : ' + 농어촌특별세 0.2%'}`;
    rows.push(
      { label: '과세표준', value: formatWon(input.standardPrice), note: '상속은 시가표준액(공시가격)이 과세표준입니다.' },
      {
        label: '납부할 취득세 합계',
        value: formatWon(result.inheritAcquisitionTax),
        note: `${rateNote} · 합계 ${formatRate(result.inheritAcquisitionTax / (input.standardPrice || 1))}`,
        strong: true,
      },
    );
    notes.push(`상속은 주택 수에 따른 중과(${formatRate(a.heavyRate8)}, ${formatRate(a.heavyRate12)})가 없습니다.`);
  }

  return (
    <div className="bg-stone-50 py-14 sm:py-20">
      <div className="max-w-4xl mx-auto px-6 sm:px-8">
        <CalcHeader
          calculator={calculator}
          intro="부동산을 매매, 증여, 부담부증여, 상속으로 취득할 때의 취득세를 계산합니다. 주택 수와 조정대상지역에 따른 중과, 가족 간 거래가 증여로 보이는 경우, 생애최초·출산·인구감소지역 감면이 적용되는지를 질문에 답하면서 확인할 수 있습니다."
          badge={`${GIFT_TAX_PARAMS.basisLabel} · 개인이 취득하는 경우`}
        />

        <section
          aria-label="계산 조건 입력"
          className="bg-white border border-stone-200 rounded-xl p-6 sm:p-8 shadow-sm space-y-10"
        >
          <fieldset>
            <legend className="text-sm font-semibold text-stone-900 mb-3">1. 어떻게 취득하나요?</legend>
            <ChoiceGroup
              name="mode"
              columns={3}
              options={[
                { value: 'sale' as Mode, title: '매매', desc: '가족이 아닌 사람에게서 삼' },
                { value: 'familySale' as Mode, title: '가족 간 매매', desc: '가족·친족에게서 삼' },
                { value: 'gift' as Mode, title: '증여', desc: '대가 없이 받음' },
                { value: 'burdened' as Mode, title: '부담부증여', desc: '대출·전세보증금을 떠안고 받음' },
                { value: 'inherit' as Mode, title: '상속', desc: '상속으로 받음' },
              ]}
              value={form.mode}
              onChange={(value) => update('mode', value)}
            />
          </fieldset>

          <fieldset>
            <legend className="text-sm font-semibold text-stone-900 mb-4">2. 취득하는 재산</legend>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <SelectField
                id="asset"
                label="재산 종류"
                value={form.asset}
                onChange={(value) => update('asset', value as FormState['asset'])}
                options={[
                  { value: 'house', label: '주택' },
                  { value: 'otherRealEstate', label: '주택 외 부동산 (토지·상가 등)' },
                  { value: 'farmland', label: '농지' },
                ]}
              />
              {mode !== 'inherit' && (
                <DateField
                  id="baseDate"
                  label={mode === 'gift' || mode === 'burdened' ? '증여일' : '취득일 (잔금일)'}
                  hint="감면 기한을 따지는 기준일입니다."
                  value={form.baseDate}
                  onChange={(value) => update('baseDate', value)}
                />
              )}
              {family && (
                <SelectField
                  id="relation"
                  label="주는 사람(파는 사람)은 나에게 누구인가요?"
                  hint="배우자, 부모·조부모, 자녀 사이의 거래는 대가 지급을 증명해야 매매로 인정됩니다."
                  value={form.relation}
                  onChange={(value) => update('relation', value)}
                  options={RELATIONS.filter((item) => item.relation !== '타인').map((item) => ({
                    value: item.relation,
                    label: item.relation,
                  }))}
                />
              )}
              {mode === 'sale' && (
                <MoneyField
                  id="price"
                  label="매매대금"
                  value={form.price}
                  onChange={(value) => update('price', value)}
                />
              )}
              {family && (
                <MoneyField
                  id="marketPrice"
                  label="시가"
                  hint="매매사례가액, 감정가액 등. 증여 취득세의 과세표준(시가인정액)입니다."
                  value={form.marketPrice}
                  onChange={(value) => update('marketPrice', value)}
                />
              )}
              {mode === 'familySale' && (
                <MoneyField
                  id="price"
                  label="실제 매매대금"
                  hint="시가보다 30%(또는 3억 원) 이상 싸면 취득세는 전부 증여로 봅니다."
                  value={form.price}
                  onChange={(value) => update('price', value)}
                />
              )}
              {mode === 'burdened' && (
                <MoneyField
                  id="debt"
                  label="인수하는 채무"
                  hint="전세보증금, 담보대출. 이 부분은 유상 취득으로 봅니다."
                  value={form.debt}
                  onChange={(value) => update('debt', value)}
                />
              )}
              {(mode === 'inherit' || (hasGiftPart && isHouse)) && (
                <MoneyField
                  id="standardPrice"
                  label="시가표준액 (공시가격)"
                  hint={
                    mode === 'inherit'
                      ? '상속 취득세의 과세표준입니다.'
                      : '조정대상지역에서 3억 원 이상이면 증여 취득세가 12%로 중과됩니다.'
                  }
                  value={form.standardPrice}
                  onChange={(value) => update('standardPrice', value)}
                />
              )}
            </div>
            {isHouse && (
              <div className="mt-5">
                <YesNoCard
                  id="small"
                  question="전용면적이 85㎡ 이하인가요?"
                  point="85㎡ 이하 주택은 농어촌특별세가 붙지 않습니다."
                  value={form.small}
                  onChange={(value) => update('small', value)}
                />
              </div>
            )}
          </fieldset>

          {mode !== 'inherit' && (isHouse || (family && mode !== 'gift')) && (
            <fieldset>
              <legend className="text-sm font-semibold text-stone-900 mb-4">3. 세율을 정하는 질문</legend>
              <div className="space-y-3">
                {family && mode !== 'gift' && (
                  <YesNoCard
                    id="proof"
                    question={
                      mode === 'burdened'
                        ? '채무를 실제로 인수한다는 것을 증빙할 수 있나요?'
                        : '대금을 실제로 지급한다는 것을 증빙할 수 있나요?'
                    }
                    point="본인의 소득, 재산 처분대금, 이미 신고한 증여자금 등으로 증명합니다. 배우자·직계존비속 간에 증빙하지 못하면 전부 증여로 봅니다."
                    value={form.proof}
                    onChange={(value) => update('proof', value)}
                  />
                )}
                {isHouse && (
                  <YesNoCard
                    id="adjustedArea"
                    question="조정대상지역에 있는 주택인가요?"
                    point="조정대상지역은 2주택부터 매매 취득세가 중과되고, 공시가격 3억 원 이상 주택의 증여는 12%입니다. 국토교통부 고시로 계약 전에 확인합니다."
                    value={form.adjustedArea}
                    onChange={(value) => update('adjustedArea', value)}
                  />
                )}
                {isHouse && hasPaidPart && (
                  <div className="rounded-lg border border-stone-200 p-4">
                    <UnitField
                      id="houseCount"
                      label="취득 후 세대의 주택 수 (이 주택 포함)"
                      hint="조합원입주권·분양권·주거용 오피스텔을 포함합니다. 상속 후 5년 이내 주택, 시가표준액 1억 원(지방 2억 원) 이하 주택 등은 빼고 셉니다."
                      unit="채"
                      value={form.houseCount}
                      onChange={(value) => update('houseCount', value)}
                    />
                  </div>
                )}
                {isHouse && hasPaidPart && houseCount === 2 && (
                  <YesNoCard
                    id="temporaryTwoHouses"
                    question="일시적 2주택인가요? (종전 주택을 처분할 예정)"
                    point="종전 주택을 3년 안에 처분하면 기본세율입니다. 두 주택이 모두 조정대상지역이면 2년입니다."
                    value={form.temporaryTwoHouses}
                    onChange={(value) => update('temporaryTwoHouses', value)}
                  >
                    <YesNoCard
                      id="previousHouseAdjusted"
                      question="종전 주택도 조정대상지역에 있나요?"
                      value={form.previousHouseAdjusted}
                      onChange={(value) => update('previousHouseAdjusted', value)}
                    />
                  </YesNoCard>
                )}
                {isHouse && hasPaidPart && houseCount >= 2 && (
                  <YesNoCard
                    id="heavyExcluded"
                    question="취득하는 주택이 중과 제외 주택인가요?"
                    point="시가표준액이 수도권 1억 원, 지방 2억 원 이하인 주택(정비구역 등 제외) 등은 주택 수와 관계없이 기본세율입니다."
                    value={form.heavyExcluded}
                    onChange={(value) => update('heavyExcluded', value)}
                  />
                )}
                {isHouse && hasGiftPart && (
                  <YesNoCard
                    id="giverOneHouse"
                    question="주는 사람이 1세대 1주택자인가요?"
                    point="1세대 1주택자가 배우자나 직계존비속에게 증여하면 증여 취득세 중과(12%)에서 빠집니다."
                    value={form.giverOneHouse}
                    onChange={(value) => update('giverOneHouse', value)}
                  />
                )}
              </div>
            </fieldset>
          )}

          {mode === 'inherit' && isHouse && (
            <fieldset>
              <legend className="text-sm font-semibold text-stone-900 mb-4">3. 세율을 정하는 질문</legend>
              <YesNoCard
                id="heirNoHouse"
                question="상속인이 무주택 가구인가요?"
                point="무주택 가구가 상속받는 1주택은 특례세율 0.8%를 적용합니다."
                value={form.heirNoHouse}
                onChange={(value) => update('heirNoHouse', value)}
              />
            </fieldset>
          )}

          {isHouse && mode !== 'inherit' && (
            <fieldset>
              <legend className="text-sm font-semibold text-stone-900 mb-1">4. 감면을 받을 수 있나요?</legend>
              {!isSale ? (
                <p className="mt-2 rounded-md bg-stone-100 px-4 py-3 text-xs sm:text-sm text-stone-700 leading-relaxed">
                  생애최초, 출산·양육, 인구감소지역 감면은 매매(유상거래)로 취득할 때만 적용됩니다.
                  증여와 부담부증여는 대상이 아닙니다.
                </p>
              ) : (
                <>
                  <p className="text-xs sm:text-sm text-stone-600 leading-relaxed mb-4">
                    해당하는 것에 답하면 감면별로 적용되는지와 안 되는 이유를 결과에서 보여 줍니다.
                  </p>
                  <div className="space-y-3">
                    <YesNoCard
                      id="firstHomeNeverOwned"
                      question="[생애최초] 본인과 배우자 모두 주택을 소유한 적이 없나요?"
                      point="12억 원 이하 주택을 처음 사면 취득세를 200만 원까지 빼 줍니다. 2028년 12월 31일까지 취득분."
                      value={form.firstHomeNeverOwned}
                      yes="없음"
                      no="있음"
                      onChange={(value) => update('firstHomeNeverOwned', value)}
                    >
                      <div className="space-y-3">
                        <YesNoCard
                          id="firstHomeLiving"
                          question="본인이 거주할 목적이고, 3년 안에 팔거나 증여·임대하지 않을 건가요?"
                          point="지키지 않으면 감면받은 세액을 추징합니다."
                          value={form.firstHomeLiving}
                          onChange={(value) => update('firstHomeLiving', value)}
                        />
                        <YesNoCard
                          id="minor"
                          question="취득하는 사람이 미성년자인가요?"
                          point="미성년자는 생애최초 감면 대상이 아닙니다."
                          value={form.minor}
                          onChange={(value) => update('minor', value)}
                        />
                        <YesNoCard
                          id="firstHomeSmall"
                          question="소형주택이거나 인구감소지역 주택인가요?"
                          point="전용 60㎡ 이하이고 3억 원(수도권 6억 원) 이하인 아파트 외 공동주택·도시형 생활주택·다가구, 또는 인구감소지역 주택이면 한도가 300만 원입니다."
                          value={form.firstHomeSmall}
                          onChange={(value) => update('firstHomeSmall', value)}
                        />
                      </div>
                    </YesNoCard>
                    <YesNoCard
                      id="hasBirth"
                      question="[출산·양육] 최근에 자녀를 출산했거나 출산 예정인가요?"
                      point="출생일부터 5년 이내(출생 전 1년 포함)에 12억 원 이하 주택을 사면 500만 원까지 빼 줍니다. 2028년 12월 31일까지 출산한 경우."
                      value={form.hasBirth}
                      onChange={(value) => update('hasBirth', value)}
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <DateField
                          id="birthDate"
                          label="자녀 출생일 (예정일)"
                          value={form.birthDate}
                          onChange={(value) => update('birthDate', value)}
                        />
                      </div>
                      <div className="mt-3">
                        <YesNoCard
                          id="birthOneHouse"
                          question="1가구 1주택이고 그 자녀와 함께 거주하나요?"
                          point="취득 후 3개월 안에 1가구 1주택이 되는 경우를 포함합니다."
                          value={form.birthOneHouse}
                          onChange={(value) => update('birthOneHouse', value)}
                        />
                      </div>
                    </YesNoCard>
                    <YesNoCard
                      id="depopulationArea"
                      question="[인구감소지역] 인구감소지역이나 인구감소관심지역의 주택인가요?"
                      point="수도권·광역시·특별자치시를 뺀 대상 지역의 주택을 사면 취득세의 25%(한도 75만 원)를 빼 줍니다. 조정대상지역은 제외."
                      value={form.depopulationArea}
                      onChange={(value) => update('depopulationArea', value)}
                    >
                      <div className="space-y-3">
                        <YesNoCard
                          id="depopulationEligible"
                          question="무주택이거나 1가구 1주택자이고, 기존 주택과 다른 시·군·구의 주택인가요?"
                          value={form.depopulationEligible}
                          onChange={(value) => update('depopulationEligible', value)}
                        />
                        <YesNoCard
                          id="depopulationOutsideCapital"
                          question="수도권 밖의 인구감소지역인가요?"
                          point="예이면 가액 한도가 12억 원, 아니오이면 3억 원입니다."
                          value={form.depopulationOutsideCapital}
                          onChange={(value) => update('depopulationOutsideCapital', value)}
                        />
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <UnitField
                            id="ordinanceRate"
                            label="조례로 추가되는 경감률"
                            hint="0~25%. 지방자치단체 조례를 확인합니다. 추가분이 있으면 한도가 150만 원입니다."
                            unit="%"
                            decimal
                            value={form.ordinanceRate}
                            onChange={(value) => update('ordinanceRate', value)}
                          />
                        </div>
                      </div>
                    </YesNoCard>
                  </div>
                </>
              )}
            </fieldset>
          )}

          <ResetBar
            onReset={() => {
              setTouched(false);
              setForm({ ...INITIAL_FORM, mode: form.mode });
            }}
          />
        </section>

        <section aria-label="계산 결과" aria-live="polite" className="mt-8">
          <EmptyOrErrors touched={touched} errors={errors} />
          {touched && result && (
            <div className="bg-white border border-stone-200 rounded-xl shadow-sm overflow-hidden">
              <div className="bg-[#142d54] text-white px-6 sm:px-8 py-7">
                <p className="text-xs sm:text-sm text-stone-200">
                  {MODE_LABEL[mode]} ·{' '}
                  {form.asset === 'house' ? '주택' : form.asset === 'farmland' ? '농지' : '주택 외 부동산'}
                </p>
                <p className="mt-3 text-sm text-stone-200">납부할 취득세 합계</p>
                <p data-testid="total-tax" className="mt-1 text-3xl sm:text-4xl font-serif font-bold tabular-nums">
                  {formatWon(total)}
                </p>
                <p className="mt-4 text-sm text-stone-100">지방교육세와 농어촌특별세를 포함한 금액입니다.</p>
              </div>
              <div className="px-6 sm:px-8 py-6 space-y-8">
                <div>
                  <h2 className="text-base font-serif font-bold text-stone-900 mb-4">세율과 세액</h2>
                  <RowList rows={rows} />
                </div>
                {reliefRows.length > 0 && (
                  <div>
                    <h2 className="text-base font-serif font-bold text-stone-900 mb-4">감면별 적용 여부</h2>
                    <ReflectList rows={reliefRows} />
                  </div>
                )}
                <NoteBox notes={notes} />
              </div>
              <ConsultFooter
                title="취득세는 계약 전에 확인해야 줄일 수 있습니다."
                body="이 결과는 입력한 값과 아래 유의사항에 따른 참고용 계산이며, 세무 자문을 대신하지 않습니다."
              />
            </div>
          )}
        </section>

        <section className="mt-14 magazine-prose max-w-none">
          <h2>취득 방식별 취득세율</h2>
          <div className="magazine-table-wrap">
            <table>
              <thead>
                <tr>
                  <th>취득 방식</th>
                  <th>세율</th>
                  <th>과세표준</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>주택 매매</td>
                  <td>1~3%. 주택 수에 따라 8%, 12%</td>
                  <td>실제 매매대금</td>
                </tr>
                <tr>
                  <td>주택 증여</td>
                  <td>3.5%. 조정대상지역의 공시가격 3억 원 이상 주택은 12%</td>
                  <td>시가인정액</td>
                </tr>
                <tr>
                  <td>상속</td>
                  <td>2.8%. 무주택 가구의 1주택은 0.8%</td>
                  <td>시가표준액</td>
                </tr>
                <tr>
                  <td>주택 외 부동산 매매</td>
                  <td>4% (농지 3%)</td>
                  <td>실제 매매대금</td>
                </tr>
              </tbody>
            </table>
          </div>
          <h2>유의사항</h2>
          <ul>
            <li>
              {GIFT_TAX_PARAMS.basisLabel}으로 계산했습니다. 개인이 취득하는 경우만 계산하며 법인의
              취득은 다루지 않습니다.
            </li>
            <li>
              감면이 여러 개에 해당하면 가장 큰 것 하나만 적용했습니다. 감면받은 취득세에는
              농어촌특별세가 과세될 수 있으며, 이 계산기는 반영하지 않았습니다.
            </li>
            <li>
              주택 수는 직접 입력한 값을 씁니다. 주택 수에서 빼는 주택에 해당하는지는 입력 전에
              따로 판단해야 합니다.
            </li>
            <li>
              증여 취득세 중과 제외는 1세대 1주택자가 배우자·직계존비속에게 증여하는 경우만
              반영했습니다. 이혼 재산분할 등 다른 제외 사유는 반영하지 않습니다.
            </li>
            <li>
              가족 간 매매의 과세표준은 매매대금으로 하되, 시가와의 차이가 5% 또는 3억 원 이상이면
              시가로 계산했습니다.
            </li>
            <li>지방 소재 준공 후 미분양 아파트 감면은 2026년 12월 31일에 끝나 넣지 않았습니다.</li>
            <li>조정대상지역 여부, 시가와 시가인정액의 산정은 직접 확인한 값을 입력해야 합니다.</li>
          </ul>
          <Designer />
        </section>
      </div>
    </div>
  );
}
