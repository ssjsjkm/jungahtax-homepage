import { WebsiteData } from '../types';

export const DEFAULT_WEBSITE_DATA: WebsiteData = {
  heroTitle: "부동산 세금,\n취득부터 상속까지.",
  heroDescription: "부동산의 특성과 거래 구조를 이해하고, 복잡한 세금 문제를 검토합니다.\n아파트·상가·토지의 상속재산 평가부터 상속세 신고, 증여와 양도까지 함께 봅니다.",
  workHeading: "부동산 세금, 거래의 전후를 함께 봅니다.",
  workIntro: [
    "같은 부동산이라도 취득 시기와 경위, 보유 현황, 거래 방식에 따라 세금은 달라집니다.",
    "당장의 세금 계산에 그치지 않고 부동산의 현재 상태와 향후 계획까지 살펴 최적의 선택을 검토합니다."
  ],
  workQuestions: [],
  workClosing: "",
  situations: [
    {
      title: "부동산 상속",
      description: "상속재산 평가, 재산 분할, 상속세 신고와 세무조사 대응"
    },
    {
      title: "증여 및 가족 간 거래",
      description: "사전 증여, 부담부증여, 저가양도, 교환 등 검토"
    },
    {
      title: "부동산 양도",
      description: "매도 시점과 순서, 비과세·감면 여부 검토"
    },
    {
      title: "재건축·재개발",
      description: "조합원입주권, 분양권 및 정비사업 단계별 세금 검토"
    },
    {
      title: "상가·토지 및 부동산 사업자",
      description: "상업용 부동산, 토지수용, 임대업·매매업의 세무 검토"
    }
  ],
  practiceCards: [
    {
      number: "01",
      title: "상속세 신고대리",
      tags: ["부동산 상속 · 상속재산 평가 · 상속세 신고"],
      description: "상속재산 평가, 재산 분할 검토, 상속세 신고, 세무조사 대응",
      href: "/services/inheritance-tax/",
      core: true
    },
    {
      number: "02",
      title: "양도세, 증여세 신고 및 자문",
      tags: ["부동산 증여 · 부담부증여 · 가족간거래", "주택 · 재건축·재개발 · 상가·토지"],
      description: "양도소득세·증여세 신고와 거래 전 세금 검토",
      href: "/services/capital-gains-gift-tax/",
      core: true
    },
    {
      number: "03",
      title: "부동산 사업자 세무",
      description: "부동산 임대업 · 매매업의 부가세 · 종합소득세"
    },
    {
      number: "04",
      title: "경정청구 및 컨설팅",
      description: "부동산 매수 및 자금출처조사 상담, 부동산 취득/양도세 경정청구, 수용토지감면"
    }
  ],
  regionsCovered: ["개포", "대치", "역삼", "압구정", "신사", "반포", "서초", "방배", "성수", "과천"],
  regionsNote: "",
  propertyTypes: [],
  propertySummary: ["재건축·재개발 부동산", "아파트", "단독·다가구·다세대 주택", "상가", "토지"],
  otherServices: [],
  homePrinciples: [
    {
      title: "고객의 상황을 세법 관점에서 다시 해석해드립니다.",
      description: "세법 용어 나열이나 결론 전달에 그치지 않습니다. 어떤 사실이 세금에 영향을 미치는지, 왜 그런 결과가 나오는지를 설명드립니다."
    },
    {
      title: "고객이 놓치기 쉬운 사실까지 함께 검토합니다.",
      description: "세금은 고객이 말한 정보만으로 판단하기 어려운 경우가 많습니다. 질문을 통해 세무 신고에 영향을 줄 수 있는 요소를 놓치지 않도록 검토합니다."
    },
    {
      title: "고객이 충분히 이해한 뒤 스스로 납득할 수 있는 선택을 하도록 돕겠습니다.",
      description: "상담의 끝에는 ‘신고를 맡겼다’에서 나아가 ‘왜 이런 결정을 했는지 이해했다’는 마음이 남기를 바랍니다."
    }
  ],
  representative: {
    name: "김소정",
    role: "대표 세무사",
    philosophy: `세무회계 정아는 2026년 설립되어, ‘식물의 줄기나 가지 끝에 생기는 눈’처럼 고객의 자산과 사업이 성장하는 기반이 되어준다는 의미를 담고 있습니다.

세무회계 정아는 신고에 앞서 ‘무엇을 결정해야 하는지’를 함께 고민합니다. 상속·증여·양도 및 다양한 업종의 기장대리, 세무 컨설팅까지, 고객에게 최선의 결정이 무엇인지 함께 고민합니다.

많은 고객은 자신이 무엇을 놓치고 있는지조차 알기 어렵습니다. 세무회계 정아는 답을 제시하기에 앞서, 고객이 무엇을 질문해야 하는지부터 함께 찾는 것에서 시작합니다.`,
    career: [
      "서강대학교 졸업 (영문학/경제학 전공)",
      "現 세무회계 정아 대표 세무사",
      "前 S&K세무회계컨설팅 근무",
      "前 세인세무법인 근무"
    ],
    quote: `자산가의 상속세 전략부터 까다로운 특수 업종의 기장까지,
현장에서 다져진 풍부한 실무 경험으로 당신의 자산을 지킵니다.`,
    phone: "02-501-3017",
    email: "sjkim@jungahtax.com",
    address: "서울시 강남구 테헤란로 151, 902호 (역삼동, 역삼하이츠빌딩)"
  },
  services: [
    {
      id: "srv-1",
      title: "상속·증여·양도 사전 시뮬레이션 보고서",
      category: "의사결정 전 시뮬레이션",
      description: "자산을 이전하기 전 미리 세액을 시뮬레이션하여 최적의 절세 전략을 수립하는 보고서입니다.",
      process: [
        "서면, 전화, 방문상담 등으로 현재 상황 파악",
        "자료 검토",
        "빠른 시일 내(최소 일주일) 1차 분석결과 전달 및 추가 자료 수집",
        "심층적인 절세 방안을 2차로 전달",
        "최종 보고서 송부"
      ],
      steps: [
        {
          title: "현재 상황 파악",
          stepLabel: "Step 01",
          description: "서면, 전화, 방문상담 등으로 현재 상황 파악"
        },
        {
          title: "자료 검토",
          stepLabel: "Step 02",
          description: "자료 검토"
        },
        {
          title: "1차 결과 전달 및 추가 자료 수집",
          stepLabel: "Step 03",
          description: "빠른 시일 내(최소 일주일) 1차 분석결과 전달 및 추가 자료 수집"
        },
        {
          title: "심층 절세 방안 검토",
          stepLabel: "Step 04",
          description: "심층적인 절세 방안을 2차로 전달"
        },
        {
          title: "최종 보고서 송부",
          stepLabel: "Step 05",
          description: "최종 보고서 송부"
        }
      ]
    }
  ],
  theme: {
    fontFamily: 'sans',
    fontSize: 'base',
    textColor: '#1c1917'
  }
};
