/**
 * 상속주택 양도세 계산기 전용 기준값
 * 세율표·공제율·기본공제는 capitalGainsTaxParams.ts 를 함께 씁니다.
 */
export const INHERITED_PARAMS = {
  /** 화면에 표시하는 적용 기준 */
  basisLabel: '2026년 12월 개정 세법 기준',

  /** 한 번에 입력할 수 있는 상속인 수 */
  maxHeirs: 6,

  /**
   * 일반주택의 '상속개시 당시 보유' 요건이 적용되기 시작한 날.
   * 이 날보다 먼저 취득한 일반주택은 상속개시 후에 취득했어도 상속주택 특례를 받습니다.
   */
  generalHouseRuleFrom: '2013-02-15',
};
