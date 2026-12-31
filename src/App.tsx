import React from 'react';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import PracticeSections from './components/PracticeSections';
import Representative from './components/Representative';
import ConsultationProcess from './components/ConsultationProcess';
import LocationSection from './components/LocationSection';
import ColumnsPreview from './components/ColumnsPreview';
import ColumnsPage from './components/ColumnsPage';
import ColumnDetailPage from './components/ColumnDetailPage';
import AcquisitionTaxCalculator from './components/AcquisitionTaxCalculator';
import CalculatorPromo from './components/CalculatorPromo';
import CalculatorsPage from './components/CalculatorsPage';
import GiftTaxCalculator from './components/GiftTaxCalculator';
import HoldingTaxCalculator from './components/HoldingTaxCalculator';
import InheritanceTaxCalculator from './components/InheritanceTaxCalculator';
import InheritedHouseCalculator from './components/InheritedHouseCalculator';
import ReconstructionCgtCalculator from './components/ReconstructionCgtCalculator';
import NotFoundPage from './components/NotFoundPage';
import Footer from './components/Footer';
import ServiceDetailPage from './components/ServiceDetailPage';
import { DEFAULT_WEBSITE_DATA } from './data/defaultData';
import { resolveRoute } from './lib/routes';

interface AppProps {
  pathname: string;
}

export default function App({ pathname }: AppProps) {
  const route = resolveRoute(pathname);
  const websiteData = DEFAULT_WEBSITE_DATA;

  const renderPage = () => {
    switch (route.type) {
      case 'home':
        return (
          <>
            {/* ① 첫 화면 */}
            <Hero
              heroTitle={websiteData.heroTitle}
              heroDescription={websiteData.heroDescription}
            />
            {/* 세금 계산기 바로가기 */}
            <CalculatorPromo variant="home" />
            {/* ② 이런 문제를 다룹니다 / ③ 주요 세무 서비스 / ④ 주요 수행 지역 및 취급 부동산 */}
            <PracticeSections
              situations={websiteData.situations}
              practiceCards={websiteData.practiceCards}
              regionsCovered={websiteData.regionsCovered}
              regionsNote={websiteData.regionsNote}
              propertyTypes={websiteData.propertyTypes}
              propertySummary={websiteData.propertySummary}
            />
            {/* ⑤ 상담 문의 */}
            <ConsultationProcess />
            {/* ⑥ 세무사 소개 */}
            <Representative representative={websiteData.representative} />
            {/* 오시는 길 */}
            <LocationSection
              address={websiteData.representative.address}
              phone={websiteData.representative.phone}
              email={websiteData.representative.email}
            />
            {/* 칼럼 */}
            <ColumnsPreview />
          </>
        );
      case 'columns':
        return <ColumnsPage />;
      case 'columns-category':
        return <ColumnsPage activeCategory={route.category} />;
      case 'column-detail':
        return <ColumnDetailPage article={route.article} />;
      case 'service-detail':
        return <ServiceDetailPage service={route.service} />;
      case 'calculators':
        return <CalculatorsPage />;
      case 'calculator-detail':
        // 계산기를 추가하면 slug 별로 화면을 연결합니다.
        if (route.calculator.slug === 'reconstruction-capital-gains-tax') {
          return <ReconstructionCgtCalculator calculator={route.calculator} />;
        }
        if (route.calculator.slug === 'capital-gains-tax') {
          return <ReconstructionCgtCalculator calculator={route.calculator} variant="house" />;
        }
        if (route.calculator.slug === 'inherited-house-capital-gains-tax') {
          return <InheritedHouseCalculator calculator={route.calculator} />;
        }
        if (route.calculator.slug === 'inheritance-tax') {
          return <InheritanceTaxCalculator calculator={route.calculator} />;
        }
        if (route.calculator.slug === 'gift-tax') {
          return <GiftTaxCalculator calculator={route.calculator} />;
        }
        if (route.calculator.slug === 'acquisition-tax') {
          return <AcquisitionTaxCalculator calculator={route.calculator} />;
        }
        if (route.calculator.slug === 'holding-tax') {
          return <HoldingTaxCalculator calculator={route.calculator} />;
        }
        return <NotFoundPage />;
      default:
        return <NotFoundPage />;
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-stone-50 text-stone-900 selection:bg-stone-200 selection:text-stone-900 font-sans">
      <Navbar currentPath={route.pathname} />
      <main className="flex-grow">{renderPage()}</main>
      <Footer />
    </div>
  );
}
