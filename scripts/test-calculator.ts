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

if (failed > 0) {
  console.error(`\n[계산기 검증] ${fixtures.length}건 중 ${failed}건이 엑셀 결과와 다릅니다.`);
  process.exit(1);
}
console.log(`\n[계산기 검증] ${fixtures.length}건 모두 엑셀 결과와 일치합니다.`);
