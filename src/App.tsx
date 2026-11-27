import React from 'react';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import HowWeWork from './components/HowWeWork';
import PracticeSections from './components/PracticeSections';
import Representative from './components/Representative';
import ConsultationProcess from './components/ConsultationProcess';
import LocationSection from './components/LocationSection';
import ColumnsPreview from './components/ColumnsPreview';
import ColumnsPage from './components/ColumnsPage';
import ColumnDetailPage from './components/ColumnDetailPage';
import NotFoundPage from './components/NotFoundPage';
import Footer from './components/Footer';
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
            {/* ② 어떻게 일하나요 */}
            <HowWeWork
              questions={websiteData.workQuestions}
              closing={websiteData.workClosing}
            />
            {/* ③ 이런 상황에 찾아오십니다 / ④ 맡고 있는 일 / ⑤ 맡아온 구역과 부동산 유형 / ⑥ 그 밖에 하는 일 */}
            <PracticeSections
              situations={websiteData.situations}
              practiceCards={websiteData.practiceCards}
              regionsCovered={websiteData.regionsCovered}
              regionsNote={websiteData.regionsNote}
              propertyTypes={websiteData.propertyTypes}
              otherServices={websiteData.otherServices}
            />
            {/* ⑧ 세무사 소개 */}
            <Representative
              representative={websiteData.representative}
              principles={websiteData.homePrinciples}
            />
            {/* ⑨ 상담 절차 (상속·증여·양도 사전 시뮬레이션 보고서) */}
            <ConsultationProcess service={websiteData.services[0]} />
            {/* 오시는 길 */}
            <LocationSection
              address={websiteData.representative.address}
              phone={websiteData.representative.phone}
              email={websiteData.representative.email}
            />
            {/* ⑩ 칼럼 */}
            <ColumnsPreview />
          </>
        );
      case 'columns':
        return <ColumnsPage />;
      case 'columns-category':
        return <ColumnsPage activeCategory={route.category} />;
      case 'column-detail':
        return <ColumnDetailPage article={route.article} />;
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
