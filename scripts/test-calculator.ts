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
import { calculateHoldingTax, HoldingTaxInput } from '../src/lib/holdingTax';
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

if (failed > 0) {
  console.error(`\n[계산기 검증] ${failed}건이 기대값과 다릅니다.`);
  process.exit(1);
}
console.log(
  `\n[계산기 검증] 양도세 엑셀 대조 ${fixtures.length}건, 세액감면 ${reductionChecked}건, 보유세 ${holdingFixtures.length + holdingChecks.length}건 모두 일치합니다.`,
);
