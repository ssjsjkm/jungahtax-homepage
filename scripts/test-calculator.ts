/**
 * 양도세 계산기 검증 스크립트
 *
 * scripts/calculator-fixtures.json 의 각 사례는 엑셀
 * 「재건축·재개발 양도소득세 계산 모델」에 입력값을 넣어 재계산한 현행 열의 결과입니다.
 * 계산기 코드가 이 값들과 1원 미만 오차로 일치하지 않으면 빌드를 중단합니다.
 *
 * 실행: npm run test:calc
 */
import fs from 'node:fs';
import path from 'node:path';
import { CGT_PARAMS } from '../src/data/capitalGainsTaxParams';
import { calculateTransfer, TRANSFER_NOTE_EXCEL, TransferInput } from '../src/lib/giftTransfer';
import {
  calculateInheritanceTax,
  INHERITANCE_NOTE_EXCEL,
  InheritanceInput,
} from '../src/lib/inheritanceTax';
import { calculateHoldingTax, HoldingTaxInput } from '../src/lib/holdingTax';
import {
  calculateInheritedCgt,
  HEIR_NOTE_EXCEL,
  InheritedInput,
  OrderNote,
  validateInheritedInput,
} from '../src/lib/inheritedHouseCgt';
import { calculateCgt, CgtInput, CgtResult } from '../src/lib/reconstructionCgt';

interface Fixture {
  name: string;
  input: CgtInput;
  expected: Partial<Record<keyof CgtResult, number>>;
  /** 엑셀이 기본공제를 250만 원으로 고정한 사례 (확대 기본공제 미적용으로 대조) */
  flatBasicDeduction?: boolean;
}

const readFixtures = (file: string) =>
  JSON.parse(fs.readFileSync(path.join(process.cwd(), 'scripts', file), 'utf-8')) as Fixture[];

// calculator-fixtures.json: 7개 시트 계산 모델(2027년까지 양도분)
// calculator-fixtures-2028.json: 상담자료 엑셀의 2027·2028·2029년 양도 시나리오(지분별)
const fixtures = [
  ...readFixtures('calculator-fixtures.json'),
  ...readFixtures('calculator-fixtures-2028.json'),
];
const FLAT_BASIC_PARAMS = {
  ...CGT_PARAMS,
  expandedBasicDeduction: { ...CGT_PARAMS.expandedBasicDeduction, enabled: false },
};

const TOLERANCE = 0.5; // 원
let failed = 0;

for (const fixture of fixtures) {
  const result = fixture.flatBasicDeduction
    ? calculateCgt(fixture.input, FLAT_BASIC_PARAMS)
    : calculateCgt(fixture.input);
  const mismatches: string[] = [];
  for (const [key, expected] of Object.entries(fixture.expected)) {
    const actual = result[key as keyof CgtResult] as number;
    if (typeof expected !== 'number' || Math.abs(actual - expected) > TOLERANCE) {
      mismatches.push(`  ${key}: 엑셀 ${expected} ≠ 계산기 ${actual}`);
    }
  }
  if (mismatches.length > 0) {
    failed += 1;
    console.error(`✗ ${fixture.name}\n${mismatches.join('\n')}`);
  } else {
    console.log(`✓ ${fixture.name} — 총 부담세액 ${Math.floor(result.totalTax).toLocaleString('ko-KR')}원`);
  }
}

// ── 청산금 세액감면 (엑셀에 없는 부분): 감면 전 세액은 엑셀 값, 감면·농특세·지방세는 산식으로 검증
const settlementFixtures = fixtures.filter((fixture) => fixture.input.scenario === 'settlement');
const capInput: CgtInput = {
  scenario: 'settlement',
  exemption: false,
  acquisitionDate: '2010-01-05',
  acquisitionPrice: 1_000_000_000,
  acquisitionExpenses: 0,
  residenceYears: 0,
  assessedValue: 10_000_000_000,
  settlementAmount: 6_000_000_000,
  transferDate: '2027-05-01',
  transferPrice: 0,
  transferExpenses: 0,
};
const reductionCases: { name: string; input: CgtInput; baseTax: number }[] = [
  ...settlementFixtures.map((fixture) => ({
    name: `${fixture.name} · 감면 10%`,
    input: { ...fixture.input, reductionApplied: true, reductionRate: 0.1 },
    baseTax: fixture.expected.incomeTax as number,
  })),
  {
    name: '감면 한도 2억 원 적용 (감면율 40%)',
    input: { ...capInput, reductionApplied: true, reductionRate: 0.4 },
    baseTax: calculateCgt(capInput).incomeTax,
  },
];
let reductionChecked = 0;
for (const testCase of reductionCases) {
  const result = calculateCgt(testCase.input);
  const rate = testCase.input.reductionRate || 0;
  const expectedReduction = Math.min(testCase.baseTax * rate, 200_000_000);
  const expectedTotal =
    (testCase.baseTax - expectedReduction) * 1.1 + expectedReduction * 0.2;
  const ok =
    Math.abs(result.taxReduction - expectedReduction) <= TOLERANCE &&
    Math.abs(result.ruralSpecialTax - expectedReduction * 0.2) <= TOLERANCE &&
    Math.abs(result.localTax - (testCase.baseTax - expectedReduction) * 0.1) <= TOLERANCE &&
    Math.abs(result.totalTax - expectedTotal) <= TOLERANCE;
  reductionChecked += 1;
  if (!ok) {
    failed += 1;
    console.error(`✗ ${testCase.name}: 감면 ${result.taxReduction}, 총 부담세액 ${result.totalTax}`);
  } else {
    console.log(
      `✓ ${testCase.name} — 감면 ${Math.round(result.taxReduction).toLocaleString('ko-KR')}원, 총 부담세액 ${Math.round(result.totalTax).toLocaleString('ko-KR')}원`,
    );
  }
}
const capResult = calculateCgt({ ...capInput, reductionApplied: true, reductionRate: 0.4 });
if (capResult.taxReduction !== 200_000_000 || capResult.reductionBeforeCap <= 200_000_000) {
  failed += 1;
  console.error('✗ 감면 한도 2억 원이 적용되지 않았습니다.');
}

// ── 보유세: 상담자료 엑셀 '보유세' 시트와 대조 (재산세는 공시가격 9억 원 초과 사례만)
interface HoldingFixture {
  name: string;
  input: HoldingTaxInput;
  expected: Record<string, number>;
}
const holdingFixtures = JSON.parse(
  fs.readFileSync(path.join(process.cwd(), 'scripts', 'holding-tax-fixtures.json'), 'utf-8'),
) as HoldingFixture[];
for (const fixture of holdingFixtures) {
  const result = calculateHoldingTax(fixture.input);
  const actual: Record<string, number | undefined> = {
    propertyTaxTotal: result.propertyTax.total,
    propertyMainTax: result.propertyTax.mainTax,
    singleTaxBase: result.single?.taxBase,
    singleTax: result.single?.tax,
    singleTotal: result.single?.total,
    jointATax: result.jointA?.tax,
    jointBTax: result.jointB?.tax,
    jointTotal: result.jointTotal ?? undefined,
  };
  const mismatches = Object.entries(fixture.expected)
    .filter(([key, expected]) => {
      const value = actual[key];
      return value === undefined || Math.abs(value - expected) > TOLERANCE;
    })
    .map(([key, expected]) => `  ${key}: 엑셀 ${expected} ≠ 계산기 ${actual[key]}`);
  if (mismatches.length > 0) {
    failed += 1;
    console.error(`✗ [보유세] ${fixture.name}\n${mismatches.join('\n')}`);
  } else {
    console.log(
      `✓ [보유세] ${fixture.name} — 보유세 합계 ${Math.round(result.total).toLocaleString('ko-KR')}원`,
    );
  }
}

// 보유세: 엑셀과 다르게 법률안·지방세법대로 만든 부분 (손계산 값)
const holdingChecks: { name: string; actual: number; expected: number }[] = [
  {
    // 그 외·비거주: 기본공제 4억 → (15억 − 4억) × 70% = 7.7억
    name: '그 외 납세자 비거주 기본공제 4억 원',
    actual: calculateHoldingTax({
      taxYear: 2027, publicPrice: 1_500_000_000, oneHouse: false, residing: false, residenceYears: 0,
      acquisitionDate: '2018-01-01', ownership: 'single', birthDateA: '1980-01-01',
    }).single!.taxBase,
    expected: 770_000_000,
  },
  {
    // 1세대 1주택 공시가격 5억: 과표 5억 × 44% = 2.2억 → 특례세율 12만 + 7천만 × 0.2% = 26만
    name: '재산세 1세대 1주택 특례세율 (공시가격 5억 원)',
    actual: calculateHoldingTax({
      taxYear: 2027, publicPrice: 500_000_000, oneHouse: true, residing: true, residenceYears: 3,
      acquisitionDate: '2020-01-01', ownership: 'single', birthDateA: '1980-01-01',
    }).propertyTax.mainTax,
    expected: 260_000,
  },
  {
    // 그 외 공시가격 5억: 과표 5억 × 60% = 3억 → 표준세율 19.5만 + 1.5억 × 0.25% = 57만
    name: '재산세 표준세율 (그 외, 공시가격 5억 원)',
    actual: calculateHoldingTax({
      taxYear: 2027, publicPrice: 500_000_000, oneHouse: false, residing: true, residenceYears: 3,
      acquisitionDate: '2020-01-01', ownership: 'single', birthDateA: '1980-01-01',
    }).propertyTax.mainTax,
    expected: 570_000,
  },
];
for (const check of holdingChecks) {
  if (Math.abs(check.actual - check.expected) > TOLERANCE) {
    failed += 1;
    console.error(`✗ [보유세] ${check.name}: 기대 ${check.expected} ≠ 계산기 ${check.actual}`);
  } else {
    console.log(`✓ [보유세] ${check.name}`);
  }
}

// ── 상속주택 양도세: 엑셀 「상속주택 양도세 계산기」의 '계산' 시트와 대조 (판정 문구 포함)
interface InheritedFixture {
  name: string;
  input: InheritedInput;
  expected: {
    heirs: Record<string, string | number | null>[];
    filingDeadline: string;
    totalTaxSum: number;
    netCashSum: number;
    general?: Record<string, string | number | null> & {
      columns: Record<string, Record<string, string | number>>;
    };
  };
}
const inheritedFixtures = JSON.parse(
  fs.readFileSync(path.join(process.cwd(), 'scripts', 'inherited-house-fixtures.json'), 'utf-8'),
) as InheritedFixture[];
const same = (actual: unknown, expected: unknown) => {
  if (typeof expected === 'number') {
    return typeof actual === 'number' && Math.abs(actual - expected) <= TOLERANCE;
  }
  return (actual ?? '') === (expected ?? '');
};
const yn = (value: boolean) => (value ? 'Y' : 'N');
for (const fixture of inheritedFixtures) {
  const mismatches: string[] = [];
  const check = (label: string, actual: unknown, expected: unknown) => {
    if (!same(actual, expected)) mismatches.push(`  ${label}: 엑셀 ${expected} ≠ 계산기 ${actual}`);
  };
  // 일반주택 지분율 합계는 엑셀이 확인 사유로만 표시하고 화면은 입력 오류로 막음
  const inputErrors = validateInheritedInput(fixture.input).filter(
    (message) => !message.startsWith('일반주택 지분율'),
  );
  if (inputErrors.length > 0) mismatches.push(`  입력 점검 실패: ${inputErrors.join(' / ')}`);
  const result = calculateInheritedCgt(fixture.input);
  fixture.expected.heirs.forEach((expected, index) => {
    const h = result.heirs[index];
    const actual: Record<string, string | number> = {
      shareClass: h.shareClass,
      priority: result.priority,
      householdStatus: h.householdStatus,
      specialStatus: h.specialStatus,
      residenceRequired: h.active ? (h.residenceRequired ? '필요' : '불필요') : '-',
      exemptionHoldingYears: h.exemptionHoldingYears,
      ownResidenceYears: h.ownResidenceYears,
      residenceYears: h.residenceYears,
      exemptionResidenceYears: h.exemptionResidenceYears,
      autoExemption: h.autoExemption,
      exemption: h.active ? yn(h.exemption) : '-',
      treatment: h.treatment,
      notes: h.active ? h.notes.map((note) => HEIR_NOTE_EXCEL[note]).join('') : '-',
      transferPrice: h.transferPrice,
      acquisitionPrice: h.acquisitionPrice,
      expenses: h.expenses,
      gain: h.gain,
      taxableGain: h.taxableGain,
      inhKind: h.inherited.kind,
      inhHoldingRate: h.inherited.holdingRate,
      inhResidenceRate: h.inherited.residenceRate,
      inhRate: h.inherited.rate,
      inhAmount: h.inherited.amount,
      addGain: h.addGain,
      addHoldingYears: h.added.holdingYears,
      addTaxableGain: h.addTaxableGain,
      addResidenceYears: h.added.residenceYears,
      addKind: h.added.kind,
      addRate: h.added.rate,
      addAmount: h.added.amount,
      totalTaxableGain: h.totalTaxableGain,
      longTermDeduction: h.longTermDeduction,
      income: h.income,
      basicDeduction: h.basicDeduction,
      taxBase: h.taxBase,
      rateHoldingYears: h.rateHoldingYears,
      basicRateTax: h.basicRateTax,
      shortTermTax: h.shortTermTax,
      incomeTax: h.incomeTax,
      localIncomeTax: h.localIncomeTax,
      totalTax: h.totalTax,
      netCash: h.netCash,
    };
    for (const [key, value] of Object.entries(expected)) {
      // 지분이 없는 상속인은 엑셀이 선순위 판정만 표시
      if (!h.active && key === 'priority') continue;
      check(`${h.name} ${key}`, actual[key], value);
    }
  });
  check('신고기한', result.filingDeadline, fixture.expected.filingDeadline);
  check('총 납부세액 합계', result.totals.totalTax, fixture.expected.totalTaxSum);
  check('세후 수령액 합계', result.totals.netCash, fixture.expected.netCashSum);

  const eg = fixture.expected.general;
  const g = result.general;
  if (eg && !g) mismatches.push('  일반주택 결과가 없습니다.');
  if (eg && g) {
    const won = (value: number) => Math.round(value).toLocaleString('en-US');
    const orderNoteExcel: Record<OrderNote, string> = {
      generalNotCounted: '입력 32행(다른 주택 수)에 일반주택을 넣었는지 확인. ',
      addShareIgnored: '추가 취득 지분은 순서 비교에 미반영. ',
      shareSumNot100: '일반주택 지분율 합계가 100%가 아님. ',
      consult: g.verdictExcel,
    };
    const actual: Record<string, string | number> = {
      heirName: g.heirName,
      treatment: g.treatment,
      ownedAtInheritance: yn(g.ownedAtInheritance),
      acquiredBefore2013: yn(g.acquiredBefore2013),
      giftWithinTwoYears: yn(g.giftWithinTwoYears),
      holdingYears: g.holdingYears,
      residenceYears: g.residenceYears,
      ownRequirement: g.ownRequirement,
      verdictExcel: g.verdictExcel,
      exempt: yn(g.exempt),
      generalNowTax: g.generalNowTax,
      orderAFirst: g.orderA.first,
      orderASecond: g.orderA.second,
      orderATotal: g.orderA.total,
      orderBFirst: g.orderB.first,
      orderBSecond: g.orderB.second,
      orderBTotal: g.orderB.total,
      better:
        g.better === 'general'
          ? `일반주택 먼저 (차이 ${won(g.difference)}원)`
          : g.better === 'inherited'
            ? `상속주택 먼저 (차이 ${won(g.difference)}원)`
            : '차이 없음',
      notes: g.notes.map((note) => orderNoteExcel[note]).join(''),
    };
    for (const [key, value] of Object.entries(eg)) {
      if (key === 'columns') continue;
      check(`일반주택 ${key}`, actual[key], value);
    }
    for (const [name, expectedColumn] of Object.entries(eg.columns)) {
      const column = g.columns[name as keyof typeof g.columns] as unknown as Record<string, unknown>;
      for (const [key, value] of Object.entries(expectedColumn)) {
        check(`일반주택 ${name} ${key}`, column[key], value);
      }
    }
  }
  if (mismatches.length > 0) {
    failed += 1;
    console.error(`✗ [상속주택] ${fixture.name}\n${mismatches.join('\n')}`);
  } else {
    console.log(
      `✓ [상속주택] ${fixture.name} — 세액 합계 ${Math.round(result.totals.totalTax).toLocaleString('ko-KR')}원`,
    );
  }
}

// ── 증여세·취득세: 엑셀 「증여세·취득세 계산기」의 '계산'·'사전증여 판단' 시트와 대조
interface TransferFixture {
  name: string;
  input: TransferInput;
  expected: Record<string, unknown> & {
    priorRows: { value: number | string; status: string; group: string }[];
    gift: Record<string, string | number>;
    burdened: Record<string, string | number>;
    sale: Record<string, string | number>;
  };
}
const transferFixtures = JSON.parse(
  fs.readFileSync(path.join(process.cwd(), 'scripts', 'gift-transfer-fixtures.json'), 'utf-8'),
) as TransferFixture[];
const METHOD_EXCEL = { gift: '증여', burdened: '부담부증여', sale: '가족 간 매매' } as const;
const RELIEF_EXCEL = { firstHome: '생애최초', birth: '출산·양육', depopulation: '인구감소지역' } as const;
for (const fixture of transferFixtures) {
  const mismatches: string[] = [];
  const check = (label: string, actual: unknown, expected: unknown) => {
    if (!same(actual, expected)) mismatches.push(`  ${label}: 엑셀 ${expected} ≠ 계산기 ${actual}`);
  };
  const result = calculateTransfer(fixture.input);
  const e = fixture.expected;
  check('확인 사유', result.notes.map((note) => TRANSFER_NOTE_EXCEL[note]).join(''), e.notes);
  check('공제 구분', result.deductionClass, e.deductionClass);
  check('유리한 방식', METHOD_EXCEL[result.best], e.best);
  check('일시적 2주택 기한', result.temporaryDeadline ?? '-', e.temporaryDeadline);
  check('상속 취득세', result.inheritAcquisitionTax, e.inheritAcquisitionTax);
  check('증여세 신고기한', result.giftFilingDeadline, e.giftFilingDeadline);
  check('동일인 사전증여 합계', result.priorSameGiverTotal, e.priorSameGiverTotal);
  check('사전증여 가산액', result.priorAdded, e.priorAdded);
  check('다른 사람 사전증여', result.priorOtherGiverTotal, e.priorOtherGiverTotal);
  e.priorRows.forEach((row, index) => {
    const actual = result.priorRows[index];
    check(`사전증여 ${index + 1} 가액`, actual.value, row.value);
    check(`사전증여 ${index + 1} 합산 여부`, actual.status, row.status);
    check(`사전증여 ${index + 1} 동일인 그룹`, actual.group, row.group);
  });
  for (const method of ['gift', 'burdened', 'sale'] as const) {
    const m = result[method];
    const relief = (key: string) => m.reliefs.find((item) => item.key === key)?.amount ?? 0;
    const actual: Record<string, unknown> = {
      ...m,
      firstHome: relief('firstHome'),
      birth: relief('birth'),
      depopulation: relief('depopulation'),
      reliefApplied: m.reliefApplied ? RELIEF_EXCEL[m.reliefApplied] : '-',
    };
    for (const [key, value] of Object.entries(e[method])) {
      check(`${METHOD_EXCEL[method]} ${key}`, actual[key], value);
    }
  }
  if (mismatches.length > 0) {
    failed += 1;
    console.error(`✗ [증여·취득세] ${fixture.name}\n${mismatches.join('\n')}`);
  } else {
    console.log(
      `✓ [증여·취득세] ${fixture.name} — 증여 ${Math.round(result.gift.total).toLocaleString('ko-KR')}원`,
    );
  }
}

// ── 상속세: 엑셀 「상속세 계산기」의 '계산'·'사전증여 판단' 시트와 대조
interface InheritanceFixture {
  name: string;
  input: InheritanceInput;
  expected: Record<string, string | number | null> & {
    priorRows: { value: number | string; status: string }[];
  };
}
const inheritanceFixtures = JSON.parse(
  fs.readFileSync(path.join(process.cwd(), 'scripts', 'inheritance-tax-fixtures.json'), 'utf-8'),
) as unknown as InheritanceFixture[];
for (const fixture of inheritanceFixtures) {
  const mismatches: string[] = [];
  const result = calculateInheritanceTax(fixture.input);
  const presumedOf = (key: string) => result.presumed.find((item) => item.key === key)?.added ?? 0;
  const actual: Record<string, unknown> = {
    ...result,
    notes: result.notes.map((note) => INHERITANCE_NOTE_EXCEL[note]).join(''),
    presumedCash: presumedOf('cash'),
    presumedRealEstate: presumedOf('realEstate'),
    presumedOther: presumedOf('other'),
    presumedDebt: presumedOf('debt'),
  };
  for (const [key, value] of Object.entries(fixture.expected)) {
    if (key === 'priorRows') continue;
    if (!same(actual[key], value)) mismatches.push(`  ${key}: 엑셀 ${value} ≠ 계산기 ${actual[key]}`);
  }
  fixture.expected.priorRows.forEach((row, index) => {
    const item = result.priorRows[index];
    if (!same(item.value, row.value) || !same(item.status, row.status))
      mismatches.push(`  사전증여 ${index + 1}: 엑셀 ${row.value}/${row.status} ≠ 계산기 ${item.value}/${item.status}`);
  });
  if (mismatches.length > 0) {
    failed += 1;
    console.error(`✗ [상속세] ${fixture.name}\n${mismatches.join('\n')}`);
  } else {
    console.log(`✓ [상속세] ${fixture.name} — 상속세 ${Math.round(result.tax).toLocaleString('ko-KR')}원`);
  }
}

if (failed > 0) {
  console.error(`\n[계산기 검증] ${failed}건이 기대값과 다릅니다.`);
  process.exit(1);
}
console.log(
  `\n[계산기 검증] 양도세 엑셀 대조 ${fixtures.length}건, 세액감면 ${reductionChecked}건, 보유세 ${holdingFixtures.length + holdingChecks.length}건, 상속주택 ${inheritedFixtures.length}건, 증여·취득세 ${transferFixtures.length}건, 상속세 ${inheritanceFixtures.length}건 모두 일치합니다.`,
);
