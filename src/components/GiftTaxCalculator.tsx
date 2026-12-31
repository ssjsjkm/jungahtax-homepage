import React, { useMemo, useState } from 'react';
import { CalculatorMeta } from '../data/calculators';
import { GIFT_TAX_PARAMS } from '../data/giftTaxParams';
import {
  AssetKind,
  calculateTransfer,
  EMPTY_TRANSFER_INPUT,
  Method,
  MethodResult,
  RELATIONS,
  relationInfo,
  TransferInput,
  TransferNote,
} from '../lib/giftTransfer';
import {
  CalcHeader,
  ConsultFooter,
  Designer,
  EmptyOrErrors,
  formatKoreanDate,
  NoteBox,
  PriorGiftEditor,
  PriorGiftForm,
  priorGiftReflectRow,
  ReflectList,
  ResetBar,
  ResultRow,
  RowList,
  SelectField,
  toPriorGiftInput,
  UnitField,
  YesNoCard,
} from './calcUi';
import { DateField, formatWon, MoneyField, toNumber, YearsField } from './ReconstructionCgtCalculator';

interface FormState {
  baseDate: string;
  relation: string;
  minor: boolean;
  grandchild: boolean;
  resident: boolean;
  asset: AssetKind;
  marketPrice: string;
  priorGifts: PriorGiftForm[];
  usedDeduction: string;
  hasMarriage: boolean;
  marriageDeduction: string;
  filed: boolean;
  priorTaxBase: string;
  priorTax: string;
  compare: boolean;
  debt: string;
  salePrice: string;
  proof: boolean;
  standardPrice: string;
  giverAcquisitionDate: string;
  giverAcquisitionPrice: string;
  giverExpenses: string;
  giverExempt: boolean;
  giverResidenceYears: string;
  adjustedArea: boolean;
  small: boolean;
  houseCount: string;
  temporaryTwoHouses: boolean;
  previousHouseAdjusted: boolean;
  heavyExcluded: boolean;
  giverOneHouse: boolean;
}

const initialForm = (): FormState => ({
  baseDate: '',
  relation: '아버지',
  minor: false,
  grandchild: false,
  resident: true,
  asset: 'cash',
  marketPrice: '',
  priorGifts: [],
  usedDeduction: '',
  hasMarriage: false,
  marriageDeduction: '',
  filed: true,
  priorTaxBase: '',
  priorTax: '',
  compare: false,
  debt: '',
  salePrice: '',
  proof: true,
  standardPrice: '',
  giverAcquisitionDate: '',
  giverAcquisitionPrice: '',
  giverExpenses: '',
  giverExempt: false,
  giverResidenceYears: '',
  adjustedArea: false,
  small: true,
  houseCount: '1',
  temporaryTwoHouses: false,
  previousHouseAdjusted: false,
  heavyExcluded: false,
  giverOneHouse: false,
});

const GRANDPARENTS = ['친할아버지', '친할머니', '외할아버지', '외할머니'];

function buildInput(form: FormState): TransferInput {
  const market = toNumber(form.marketPrice);
  const compare = form.compare && form.asset !== 'cash';
  const ascendant = relationInfo(form.relation).deductionClass === '직계존속';
  return {
    ...EMPTY_TRANSFER_INPUT,
    baseDate: form.baseDate,
    relation: form.relation,
    minor: form.minor,
    grandchild: GRANDPARENTS.includes(form.relation) && form.grandchild,
    asset: form.asset,
    marketPrice: market,
    standardPrice: compare ? toNumber(form.standardPrice) : 0,
    debt: compare ? toNumber(form.debt) : 0,
    salePrice: compare ? toNumber(form.salePrice) : market,
    proof: form.proof,
    resident: form.resident,
    priorGifts: form.priorGifts.map(toPriorGiftInput),
    usedDeduction: toNumber(form.usedDeduction),
    marriageDeduction: ascendant && form.hasMarriage ? toNumber(form.marriageDeduction) : 0,
    priorTaxBase: toNumber(form.priorTaxBase),
    priorTax: toNumber(form.priorTax),
    filed: form.filed,
    giverAcquisitionDate: compare ? form.giverAcquisitionDate : '',
    giverAcquisitionPrice: compare ? toNumber(form.giverAcquisitionPrice) : 0,
    giverExpenses: compare ? toNumber(form.giverExpenses) : 0,
    giverExempt: compare && form.giverExempt,
    giverResidenceYears: compare ? toNumber(form.giverResidenceYears) : 0,
    adjustedArea: form.adjustedArea,
    small: form.small,
    houseCount: Math.max(1, toNumber(form.houseCount)),
    temporaryTwoHouses: form.temporaryTwoHouses,
    previousHouseAdjusted: form.previousHouseAdjusted,
    heavyExcluded: form.heavyExcluded,
    giverOneHouse: form.giverOneHouse,
  };
}

function validate(form: FormState): string[] {
  const errors: string[] = [];
  if (!form.baseDate) errors.push('증여일을 입력해 주세요.');
  if (!(toNumber(form.marketPrice) > 0)) errors.push('증여받는 재산의 가액을 입력해 주세요.');
  if (form.compare && form.asset !== 'cash') {
    if (!form.giverAcquisitionDate) errors.push('비교: 주는 사람이 이 재산을 취득한 날을 입력해 주세요.');
    if (!(toNumber(form.salePrice) > 0)) errors.push('비교: 가족 간 매매로 할 때의 매매대금을 입력해 주세요.');
  }
  return errors;
}

const METHOD_LABEL: Record<Method, string> = { gift: '증여', burdened: '부담부증여', sale: '가족 간 매매' };

const NOTE_LABEL: Record<TransferNote, string> = {
  nonResident: '받는 사람이 비거주자이면 공제가 달라지므로 상담이 필요합니다.',
  burdenedProof:
    '부담부증여: 배우자·직계존비속 간에는 채무를 인수하지 않은 것으로 추정하므로, 금융회사 채무나 임대차계약서 등으로 객관적으로 증명해야 합니다.',
  saleLowPriceGift: '가족 간 매매: 시가보다 30%(또는 3억 원) 이상 싸게 사서 그 초과분에 증여세가 나옵니다.',
  saleUnfair: '가족 간 매매: 대금과 시가의 차이가 5%(또는 3억 원) 이상이어서 파는 사람의 양도세를 시가로 계산했습니다.',
  noProof: '대가를 지급한 사실을 증빙하지 못해 취득세는 전부 증여로 계산했습니다.',
  saleTreatedAsGift: '가족 간 매매: 대금이 시가보다 30%(또는 3억 원) 이상 낮아 취득세는 전부 증여로 계산했습니다.',
  reliefOverlap: '',
  notRealEstate: '',
};

function giftRows(m: MethodResult, form: FormState, deductionClass: string, sameTotal: number): ResultRow[] {
  const rows: ResultRow[] = [{ label: '이번 증여재산가액', value: formatWon(m.giftPart) }];
  if (sameTotal > 0) {
    rows.push({
      label: '같은 사람에게서 10년 안에 받은 증여',
      value: `+ ${formatWon(m.giftPart > 0 ? m.priorAdded : 0)}`,
      note:
        m.priorAdded === 0
          ? `합계 ${formatWon(sameTotal)}: 1천만 원 미만이어서 더하지 않습니다.`
          : '부모는 한 사람으로, 조부모도 한 사람으로 보아 합산합니다.',
    });
  }
  rows.push(
    { label: '증여세 과세가액', value: formatWon(m.giftTaxable) },
    {
      label: '증여재산공제',
      value: `− ${formatWon(m.giftDeduction)}`,
      note:
        deductionClass === '없음'
          ? '친족이 아니면 증여재산공제가 없습니다.'
          : `${deductionClass === '기타친족' ? '그 밖의 친족' : deductionClass} 공제 한도 ${formatWon(m.deductionLimit)} (10년간 합계)${
              toNumber(form.usedDeduction) > 0 ? ` − 이미 쓴 공제 ${formatWon(toNumber(form.usedDeduction))}` : ''
            }${deductionClass === '직계존속' && form.minor ? ' · 미성년자' : ''}`,
    },
  );
  if (m.marriageDeduction > 0) {
    rows.push({
      label: '혼인·출산 증여재산공제',
      value: `− ${formatWon(m.marriageDeduction)}`,
      note: '직계존속에게서 받을 때만. 평생 1억 원 한도',
    });
  }
  rows.push(
    { label: '증여세 과세표준', value: formatWon(m.giftTaxBase) },
    { label: '산출세액', value: formatWon(m.giftTaxBeforeCredit), note: '세율 10~50%' },
  );
  if (m.generationSurcharge > 0) {
    rows.push({
      label: '세대생략 할증',
      value: `+ ${formatWon(m.generationSurcharge)}`,
      note: '조부모가 손자녀에게 증여하면 30%(미성년자가 20억 원 초과로 받으면 40%)를 더합니다.',
    });
  }
  if (m.priorTaxCredit > 0) {
    rows.push({
      label: '납부세액공제 (과거 증여 때 낸 세액)',
      value: `− ${formatWon(m.priorTaxCredit)}`,
    });
  }
  rows.push(
    {
      label: '신고세액공제',
      value: `− ${formatWon(m.filingCredit)}`,
      note: form.filed ? '신고기한 안에 신고하면 3%' : '신고기한 안에 신고하지 않으면 공제가 없습니다.',
    },
    { label: '납부할 증여세', value: formatWon(m.giftTax), strong: true },
  );
  return rows;
}

interface Props {
  calculator: CalculatorMeta;
}

export default function GiftTaxCalculator({ calculator }: Props) {
  const [form, setForm] = useState<FormState>(initialForm);
  const [touched, setTouched] = useState(false);
  const update = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setTouched(true);
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const input = useMemo(() => buildInput(form), [form]);
  const errors = useMemo(() => validate(form), [form]);
  const result = useMemo(() => (errors.length === 0 ? calculateTransfer(input) : null), [input, errors]);

  const info = relationInfo(form.relation);
  const realEstate = form.asset !== 'cash';
  const isHouse = form.asset === 'house';
  const compare = form.compare && realEstate;
  const houseCount = Math.max(1, toNumber(form.houseCount));
  const hasSameGiverPrior = result ? result.priorRows.some((row) => row.sameGiver && row.status === 'Y') : false;

  const compareNotes = result
    ? result.notes.map((note) => NOTE_LABEL[note]).filter((text) => text !== '')
    : [];
  const methods: MethodResult[] = result ? [result.gift, result.burdened, result.sale] : [];

  return (
    <div className="bg-stone-50 py-14 sm:py-20">
      <div className="max-w-4xl mx-auto px-6 sm:px-8">
        <CalcHeader
          calculator={calculator}
          intro="증여세를 계산합니다. 과거에 받은 돈과 재산 중 무엇이 이번 증여와 합산되는지를 질문에 답하면서 확인하고, 부동산은 증여, 부담부증여, 가족 간 매매 중 어느 방식의 세금이 적은지 비교할 수 있습니다."
          badge={`${GIFT_TAX_PARAMS.basisLabel} · 받는 사람이 거주자인 경우`}
        />

        <section
          aria-label="계산 조건 입력"
          className="bg-white border border-stone-200 rounded-xl p-6 sm:p-8 shadow-sm space-y-10"
        >
          <fieldset>
            <legend className="text-sm font-semibold text-stone-900 mb-4">1. 이번에 받는 증여</legend>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <DateField
                id="baseDate"
                label="증여일"
                hint="이 날부터 거슬러 10년 안에 받은 증여를 합산합니다."
                value={form.baseDate}
                onChange={(value) => update('baseDate', value)}
              />
              <SelectField
                id="relation"
                label="주는 사람은 나에게 누구인가요?"
                hint="관계에 따라 증여재산공제가 달라집니다."
                value={form.relation}
                onChange={(value) => update('relation', value)}
                options={RELATIONS.map((item) => ({ value: item.relation, label: item.relation }))}
              />
              <SelectField
                id="asset"
                label="받는 재산"
                value={form.asset}
                onChange={(value) => update('asset', value as AssetKind)}
                options={[
                  { value: 'cash', label: '현금·예금·주식 등' },
                  { value: 'house', label: '주택' },
                  { value: 'otherRealEstate', label: '주택 외 부동산 (토지·상가 등)' },
                  { value: 'farmland', label: '농지' },
                ]}
              />
              <MoneyField
                id="marketPrice"
                label={realEstate ? '시가' : '받는 금액'}
                hint={realEstate ? '매매사례가액, 감정가액 등 세법상 평가액' : undefined}
                value={form.marketPrice}
                onChange={(value) => update('marketPrice', value)}
              />
            </div>
            <div className="mt-5 space-y-3">
              {info.deductionClass === '직계존속' && (
                <YesNoCard
                  id="minor"
                  question="받는 사람이 미성년자인가요?"
                  point="미성년자가 직계존속에게서 받으면 증여재산공제가 5천만 원이 아니라 2천만 원입니다."
                  value={form.minor}
                  onChange={(value) => update('minor', value)}
                />
              )}
              {GRANDPARENTS.includes(form.relation) && (
                <YesNoCard
                  id="grandchild"
                  question="부모가 살아 계신 상태에서 조부모에게서 받나요? (세대생략 증여)"
                  point="자녀를 건너뛰어 손자녀에게 증여하면 세액에 30%를 더합니다. 부모가 먼저 돌아가셔서 대신 받는 관계(대습상속 관계)이면 아니오."
                  value={form.grandchild}
                  onChange={(value) => update('grandchild', value)}
                />
              )}
              <YesNoCard
                id="resident"
                question="받는 사람이 국내 거주자인가요?"
                point="비거주자는 증여재산공제를 받지 못하는 등 계산이 달라집니다."
                value={form.resident}
                onChange={(value) => update('resident', value)}
              />
            </div>
          </fieldset>

          <fieldset>
            <legend className="text-sm font-semibold text-stone-900 mb-1">
              2. 과거에 받은 것 중 증여에 해당하는 것이 있나요?
            </legend>
            <p className="text-xs sm:text-sm text-stone-600 leading-relaxed mb-4">
              증여세를 신고하지 않았어도 아래에 해당하면 증여입니다. 같은 사람에게서 10년 안에 받은
              것은 이번 증여와 합쳐서 세율을 적용합니다. 해당하는 질문의 "해당함"을 누르고 금액을
              적어 주세요.
            </p>
            <PriorGiftEditor
              idPrefix="prior"
              gifts={form.priorGifts}
              onChange={(gifts) => update('priorGifts', gifts)}
              partyLabel="준 사람"
              partyOptions={RELATIONS.map((item) => item.relation)}
            />
          </fieldset>

          <fieldset>
            <legend className="text-sm font-semibold text-stone-900 mb-4">3. 공제</legend>
            <div className="space-y-3">
              {info.deductionClass === '직계존속' && (
                <YesNoCard
                  id="hasMarriage"
                  question="혼인신고일 전후 2년 이내이거나, 자녀 출생일부터 2년 이내에 받나요?"
                  point="직계존속에게서 받으면 일반 증여재산공제와 별도로 1억 원까지 더 공제합니다. 평생 1억 원 한도입니다."
                  value={form.hasMarriage}
                  onChange={(value) => update('hasMarriage', value)}
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <MoneyField
                      id="marriageDeduction"
                      label="이번에 공제받을 금액"
                      hint="1억 원에서 이미 쓴 금액을 뺀 나머지 안에서 입력합니다."
                      value={form.marriageDeduction}
                      onChange={(value) => update('marriageDeduction', value)}
                    />
                  </div>
                </YesNoCard>
              )}
              <YesNoCard
                id="filed"
                question="신고기한 안에 신고하나요?"
                point="증여일이 속하는 달의 말일부터 3개월 안에 신고하면 세액의 3%를 공제합니다."
                value={form.filed}
                onChange={(value) => update('filed', value)}
              />
            </div>
            {info.deductionClass !== '없음' && (
              <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-5">
                <MoneyField
                  id="usedDeduction"
                  label="다른 증여자에게서 받을 때 이미 쓴 증여재산공제"
                  hint="예: 아버지 증여를 계산하는데, 10년 안에 할아버지에게서 받으면서 쓴 공제. 직계존속 공제는 부모와 조부모를 합쳐 하나의 한도입니다."
                  value={form.usedDeduction}
                  onChange={(value) => update('usedDeduction', value)}
                />
              </div>
            )}
            {hasSameGiverPrior && (
              <details className="mt-5">
                <summary className="cursor-pointer text-xs sm:text-sm font-semibold text-[#142d54]">
                  과거 증여를 신고한 적이 있다면 (증여세 신고서가 있을 때만)
                </summary>
                <p className="mt-2 text-xs text-stone-600 leading-relaxed">
                  비워 두면 과거에 낸 증여세를 빼지 않고 계산합니다. 실제로 낸 세액이 있으면 이번
                  세액이 그만큼 줄어듭니다.
                </p>
                <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <MoneyField
                    id="priorTaxBase"
                    label="합산되는 과거 증여분의 증여세 과세표준"
                    value={form.priorTaxBase}
                    onChange={(value) => update('priorTaxBase', value)}
                  />
                  <MoneyField
                    id="priorTax"
                    label="합산되는 과거 증여분의 산출세액"
                    value={form.priorTax}
                    onChange={(value) => update('priorTax', value)}
                  />
                </div>
              </details>
            )}
          </fieldset>

          {realEstate && (
            <fieldset>
              <legend className="text-sm font-semibold text-stone-900 mb-3">
                4. 넘기는 방식을 비교해 볼까요? (선택)
              </legend>
              <YesNoCard
                id="compare"
                question="증여, 부담부증여, 가족 간 매매의 세금을 비교할까요?"
                point="같은 부동산을 세 가지 방식으로 넘길 때의 증여세(받는 사람), 양도세(주는 사람), 취득세(받는 사람)를 나란히 계산합니다."
                value={form.compare}
                onChange={(value) => update('compare', value)}
              >
                <div className="space-y-6">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <MoneyField
                      id="debt"
                      label="부담부증여: 받는 사람이 인수할 채무"
                      hint="전세보증금, 담보대출. 없으면 비워 둡니다."
                      value={form.debt}
                      onChange={(value) => update('debt', value)}
                    />
                    <MoneyField
                      id="salePrice"
                      label="가족 간 매매: 실제 매매대금"
                      hint="시가보다 30%(또는 3억 원) 이상 싸면 그 초과분은 증여로 봅니다."
                      value={form.salePrice}
                      onChange={(value) => update('salePrice', value)}
                    />
                    {isHouse && (
                      <MoneyField
                        id="standardPrice"
                        label="시가표준액 (공시가격)"
                        hint="조정대상지역에서 3억 원 이상이면 증여 취득세가 12%입니다."
                        value={form.standardPrice}
                        onChange={(value) => update('standardPrice', value)}
                      />
                    )}
                  </div>
                  <YesNoCard
                    id="proof"
                    question="채무 인수나 대금 지급 능력을 증빙할 수 있나요?"
                    point="받는 사람의 소득, 재산 처분대금, 이미 신고한 증여자금 등. 배우자·직계존비속 간에 증빙하지 못하면 취득세는 전부 증여로 봅니다."
                    value={form.proof}
                    onChange={(value) => update('proof', value)}
                  />
                  <div>
                    <p className="text-xs font-semibold text-stone-600 mb-3">
                      주는 사람의 양도세 계산에 필요한 정보
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                      <DateField
                        id="giverAcquisitionDate"
                        label="주는 사람의 취득일"
                        value={form.giverAcquisitionDate}
                        onChange={(value) => update('giverAcquisitionDate', value)}
                      />
                      <MoneyField
                        id="giverAcquisitionPrice"
                        label="주는 사람의 취득가액"
                        value={form.giverAcquisitionPrice}
                        onChange={(value) => update('giverAcquisitionPrice', value)}
                      />
                      <MoneyField
                        id="giverExpenses"
                        label="필요경비"
                        hint="취득 부대비용, 자본적 지출"
                        value={form.giverExpenses}
                        onChange={(value) => update('giverExpenses', value)}
                      />
                    </div>
                    {isHouse && (
                      <div className="mt-4">
                        <YesNoCard
                          id="giverExempt"
                          question="주는 사람이 1세대 1주택 비과세 요건을 갖췄나요?"
                          point="갖췄으면 12억 원 초과분만 과세하고 1세대 1주택 공제율을 적용합니다."
                          value={form.giverExempt}
                          onChange={(value) => update('giverExempt', value)}
                        />
                        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <YearsField
                            id="giverResidenceYears"
                            label="주는 사람이 이 주택에 거주한 기간"
                            hint="2028년 이후 양도분은 거주기간에 따라 공제율이 달라집니다."
                            value={form.giverResidenceYears}
                            onChange={(value) => update('giverResidenceYears', value)}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                  {isHouse && (
                    <div>
                      <p className="text-xs font-semibold text-stone-600 mb-3">취득세 세율을 정하는 질문</p>
                      <div className="space-y-3">
                        <YesNoCard
                          id="adjustedArea"
                          question="조정대상지역에 있는 주택인가요?"
                          value={form.adjustedArea}
                          onChange={(value) => update('adjustedArea', value)}
                        />
                        <YesNoCard
                          id="small"
                          question="전용면적이 85㎡ 이하인가요?"
                          point="85㎡ 이하 주택은 농어촌특별세가 붙지 않습니다."
                          value={form.small}
                          onChange={(value) => update('small', value)}
                        />
                        <YesNoCard
                          id="giverOneHouse"
                          question="주는 사람이 1세대 1주택자인가요?"
                          point="1세대 1주택자가 배우자나 직계존비속에게 증여하면 증여 취득세 중과(12%)에서 빠집니다."
                          value={form.giverOneHouse}
                          onChange={(value) => update('giverOneHouse', value)}
                        />
                        <div className="rounded-lg border border-stone-200 bg-white p-4">
                          <UnitField
                            id="houseCount"
                            label="취득 후 받는 사람 세대의 주택 수 (이 주택 포함)"
                            hint="부담부증여의 채무 부분과 매매에 적용하는 세율을 정합니다."
                            unit="채"
                            value={form.houseCount}
                            onChange={(value) => update('houseCount', value)}
                          />
                        </div>
                        {houseCount === 2 && (
                          <YesNoCard
                            id="temporaryTwoHouses"
                            question="일시적 2주택인가요?"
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
                        {houseCount >= 2 && (
                          <YesNoCard
                            id="heavyExcluded"
                            question="취득하는 주택이 중과 제외 주택인가요?"
                            point="시가표준액이 수도권 1억 원, 지방 2억 원 이하인 주택 등"
                            value={form.heavyExcluded}
                            onChange={(value) => update('heavyExcluded', value)}
                          />
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </YesNoCard>
            </fieldset>
          )}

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
                  {form.relation}에게서 받는 증여 · 증여재산공제 구분:{' '}
                  {result.deductionClass === '기타친족' ? '그 밖의 친족' : result.deductionClass}
                </p>
                <p className="mt-3 text-sm text-stone-200">납부할 증여세</p>
                <p data-testid="total-tax" className="mt-1 text-3xl sm:text-4xl font-serif font-bold tabular-nums">
                  {formatWon(result.gift.giftTax)}
                </p>
                <p className="mt-4 text-sm text-stone-100">
                  신고·납부기한 {formatKoreanDate(result.giftFilingDeadline)}
                </p>
              </div>
              <div className="px-6 sm:px-8 py-6 space-y-8">
                {!form.resident && <NoteBox notes={[NOTE_LABEL.nonResident]} />}
                <div>
                  <h2 className="text-base font-serif font-bold text-stone-900 mb-4">증여세 계산</h2>
                  <RowList
                    rows={giftRows(result.gift, form, result.deductionClass, result.priorSameGiverTotal)}
                  />
                </div>
                {result.priorRows.length > 0 && (
                  <div>
                    <h2 className="text-base font-serif font-bold text-stone-900 mb-1">
                      과거에 받은 것의 반영 내역
                    </h2>
                    <p className="text-xs text-stone-500 mb-4">
                      {form.relation}({result.giverGroup})에게서 10년 안에 받은 것만 이번 증여에 더합니다.
                    </p>
                    <ReflectList
                      rows={result.priorRows.map((row) =>
                        priorGiftReflectRow(row.index, row.gift, row.value, row.status, 10, !row.sameGiver),
                      )}
                    />
                  </div>
                )}

                {compare && (
                  <div>
                    <h2 className="text-base font-serif font-bold text-stone-900 mb-4">넘기는 방식 비교</h2>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      {methods.map((m) => (
                        <div
                          key={m.method}
                          data-testid={`method-${m.method}`}
                          className={`rounded-lg border p-4 ${
                            result.best === m.method ? 'border-[#142d54] bg-[#f6f8fb]' : 'border-stone-200'
                          }`}
                        >
                          <p className="text-sm font-semibold text-stone-900">
                            {METHOD_LABEL[m.method]}
                            {result.best === m.method && (
                              <span className="ml-2 rounded bg-[#142d54] px-1.5 py-0.5 text-[11px] font-semibold text-white">
                                세금 최소
                              </span>
                            )}
                          </p>
                          <dl className="mt-3 space-y-2 text-sm tabular-nums">
                            {(
                              [
                                ['증여세', '받는 사람', m.giftTax],
                                ['양도세', '주는 사람', m.transferTax],
                                ['취득세', '받는 사람', m.acquisitionTotal],
                              ] as const
                            ).map(([label, who, amount]) => (
                              <div key={label} className="flex items-baseline justify-between gap-2">
                                <dt className="text-stone-600">
                                  {label}
                                  <span className="block text-[11px] text-stone-500">{who}</span>
                                </dt>
                                <dd className="text-stone-800 whitespace-nowrap">{formatWon(amount)}</dd>
                              </div>
                            ))}
                            <div className="flex items-baseline justify-between gap-2 border-t border-stone-200 pt-2">
                              <dt className="font-semibold text-stone-900">합계</dt>
                              <dd
                                data-testid={`method-${m.method}-total`}
                                className="font-semibold text-stone-900 whitespace-nowrap"
                              >
                                {formatWon(m.total)}
                              </dd>
                            </div>
                          </dl>
                          <p className="mt-3 text-xs text-stone-500 leading-relaxed">
                            {m.method === 'gift' && '전부 증여'}
                            {m.method === 'burdened' &&
                              `채무 ${formatWon(m.paidPart)}은 양도, 나머지 ${formatWon(m.giftPart)}은 증여`}
                            {m.method === 'sale' &&
                              (m.giftPart > 0
                                ? `대금 ${formatWon(m.paidPart)}. 저가 양수로 ${formatWon(m.giftPart)}은 증여`
                                : `대금 ${formatWon(m.paidPart)}`)}
                          </p>
                        </div>
                      ))}
                    </div>
                    <p className="mt-4 text-xs sm:text-sm text-stone-600 leading-relaxed">
                      세금만 비교한 결과입니다. 매매는 실제로 대금이 오가야 하고, 부담부증여는 채무를
                      실제로 넘겨야 합니다. 주택 수에 따른 양도세 중과와 취득세 감면은 넣지 않았습니다.
                    </p>
                    <div className="mt-4">
                      <NoteBox notes={compareNotes.filter((text) => text !== NOTE_LABEL.nonResident)} />
                    </div>
                  </div>
                )}
              </div>
              <ConsultFooter
                title="증여는 시기와 방식에 따라 세금이 크게 달라집니다."
                body="이 결과는 입력한 값과 아래 유의사항에 따른 참고용 계산이며, 세무 자문을 대신하지 않습니다."
              />
            </div>
          )}
        </section>

        <section className="mt-14 magazine-prose max-w-none">
          <h2>증여재산공제 (10년간 합계)</h2>
          <div className="magazine-table-wrap">
            <table>
              <thead>
                <tr>
                  <th>주는 사람</th>
                  <th>공제 한도</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>배우자</td>
                  <td>6억 원</td>
                </tr>
                <tr>
                  <td>직계존속 (부모·조부모)</td>
                  <td>5천만 원 (받는 사람이 미성년자이면 2천만 원)</td>
                </tr>
                <tr>
                  <td>직계비속 (자녀)</td>
                  <td>5천만 원</td>
                </tr>
                <tr>
                  <td>그 밖의 친족</td>
                  <td>1천만 원</td>
                </tr>
                <tr>
                  <td>혼인·출산 (직계존속에게서)</td>
                  <td>별도로 1억 원</td>
                </tr>
              </tbody>
            </table>
          </div>
          <h2>유의사항</h2>
          <ul>
            <li>
              {GIFT_TAX_PARAMS.basisLabel}으로 계산했습니다. 받는 사람이 거주자인 경우만 계산합니다.
            </li>
            <li>
              같은 사람에게서 10년 안에 받은 증여재산가액의 합계가 1천만 원 이상이면 이번 증여에
              더합니다. 부모는 한 사람으로, 조부모도 한 사람으로 봅니다. 같은 관계가 여러 명이면
              (형제 2명 등) 사람별로 따로 계산해야 합니다.
            </li>
            <li>
              무이자·저리 대여, 부동산 무상 사용, 가족법인 대여는 입력한 기간을 연 단위(부동산은 5년
              단위)로 곱해 계산합니다. 가족법인 대여는 법인세 상당액 차감과 지배주주 판정을
              반영하지 않습니다.
            </li>
            <li>
              증여재산공제는 한도에서 다른 증여자에게서 받을 때 이미 쓴 공제를 뺀 금액으로
              계산합니다.
            </li>
            <li>
              방식 비교의 양도세에는 다주택 중과세율, 비사업용 토지 중과, 증여 후 양도 시
              이월과세를 반영하지 않습니다. 주택 외 부동산의 장기보유특별공제는 연 2%(한도 30%)를
              적용했습니다.
            </li>
            <li>
              가족 간 저가 매매의 증여세는 특수관계인 사이의 거래 기준으로 계산했습니다. 창업자금·
              가업승계 증여세 과세특례는 다루지 않습니다.
            </li>
            <li>부동산의 시가 산정과 비상장주식 평가는 직접 확인한 값을 입력해야 합니다.</li>
          </ul>
          <Designer />
        </section>
      </div>
    </div>
  );
}
