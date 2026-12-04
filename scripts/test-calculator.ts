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
import { calculateCgt, CgtInput, CgtResult } from '../src/lib/reconstructionCgt';

interface Fixture {
  name: string;
  input: CgtInput;
  expected: Partial<Record<keyof CgtResult, number>>;
}

const fixturesPath = path.join(process.cwd(), 'scripts', 'calculator-fixtures.json');
const fixtures = JSON.parse(fs.readFileSync(fixturesPath, 'utf-8')) as Fixture[];

const TOLERANCE = 0.5; // 원
let failed = 0;

for (const fixture of fixtures) {
  const result = calculateCgt(fixture.input);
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

if (failed > 0) {
  console.error(`\n[계산기 검증] ${failed}건이 기대값과 다릅니다.`);
  process.exit(1);
}
console.log(
  `\n[계산기 검증] 엑셀 대조 ${fixtures.length}건, 세액감면 ${reductionChecked}건 모두 일치합니다.`,
);
