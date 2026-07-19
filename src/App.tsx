import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { RefreshCw } from 'lucide-react';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import Representative from './components/Representative';
import Services from './components/Services';
import Footer from './components/Footer';
import { WebsiteData } from './types';
import { DEFAULT_WEBSITE_DATA } from './data/defaultData';

export default function App() {
  const [activeSection, setActiveSection] = useState<string>('home');
  const [websiteData, setWebsiteData] = useState<WebsiteData | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Load website data from Express API or fallback
  const fetchWebsiteData = async () => {
    try {
      const res = await fetch('/api/data');
      if (res.ok) {
        const contentType = res.headers.get("content-type");
        if (contentType && contentType.includes("application/json")) {
          const json = await res.json();
          setWebsiteData(json);
          localStorage.setItem('jungah_website_data', JSON.stringify(json));
          return;
        }
      }
      throw new Error("Express API not responding with JSON");
    } catch (err) {
      console.warn("Primary database sources not available. Falling back to LocalStorage:", err);
      const localSaved = localStorage.getItem('jungah_website_data');
      if (localSaved) {
        try {
          setWebsiteData(JSON.parse(localSaved));
        } catch (e) {
          setWebsiteData(DEFAULT_WEBSITE_DATA);
        }
      } else {
        setWebsiteData(DEFAULT_WEBSITE_DATA);
      }
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchWebsiteData();
  }, []);

  // Render proper view based on active section
  const renderThemeStyles = () => {
    if (!websiteData?.theme) return null;
    const { fontFamily, fontSize, textColor } = websiteData.theme;
    
    let fontCSS = '';
    if (fontFamily === 'serif') {
      fontCSS = `
        body, .font-sans, .font-serif, p, span, h1, h2, h3, h4, h5, h6, li, button, input, textarea {
          font-family: 'Playfair Display', ui-serif, Georgia, serif !important;
        }
      `;
    } else if (fontFamily === 'mono') {
      fontCSS = `
        body, .font-sans, .font-serif, p, span, h1, h2, h3, h4, h5, h6, li, button, input, textarea {
          font-family: 'JetBrains Mono', ui-monospace, monospace !important;
        }
      `;
    } else if (fontFamily === 'sans') {
      fontCSS = `
        body, .font-sans, .font-serif, p, span, h1, h2, h3, h4, h5, h6, li, button, input, textarea {
          font-family: 'Inter', ui-sans-serif, system-ui, sans-serif !important;
        }
      `;
    }

    let sizeCSS = '';
    if (fontSize === 'sm') {
      sizeCSS = `
        html, body {
          font-size: 14px !important;
        }
      `;
    } else if (fontSize === 'lg') {
      sizeCSS = `
        html, body {
          font-size: 18px !important;
        }
      `;
    } else {
      sizeCSS = `
        html, body {
          font-size: 16px !important;
        }
      `;
    }

    let colorCSS = '';
    if (textColor) {
      colorCSS = `
        body, .text-stone-900, .text-stone-800, h1, h2, h3, h4, h5, h6 {
          color: ${textColor} !important;
        }
        .text-stone-600, .text-stone-700, p, li, span:not(.font-mono) {
          color: ${textColor} !important;
          opacity: 0.9;
        }
        .text-stone-400, .text-stone-500 {
          color: ${textColor} !important;
          opacity: 0.6;
        }
        
        /* Force clear white text inside navy and dark background panels */
        footer, 
        footer *, 
        footer span, 
        footer p, 
        footer li, 
        footer button, 
        footer a, 
        footer div, 
        footer span:not(.font-mono) {
          color: #ffffff !important;
          opacity: 1 !important;
        }
        
        .bg-stone-900, .bg-stone-900 *,
        button.bg-stone-900, button.bg-stone-800,
        button.bg-stone-900 *, button.bg-stone-800 *,
        .text-white, .text-stone-100, .text-stone-200 {
          color: #ffffff !important;
          opacity: 1 !important;
        }
        
        /* Subtitles or lighter texts on dark/navy panels */
        .text-stone-300, .text-stone-400 {
          color: #d6d3d1 !important;
          opacity: 0.8 !important;
        }
      `;
    }

    return (
      <style>{`
        ${fontCSS}
        ${sizeCSS}
        ${colorCSS}
      `}</style>
    );
  };

  const renderContent = () => {
    if (isLoading || !websiteData) {
      return (
        <div className="flex flex-col items-center justify-center min-h-[600px] bg-stone-50">
          <RefreshCw className="h-8 w-8 text-stone-400 animate-spin" />
          <p className="text-stone-500 text-sm mt-3 font-medium">세무회계 정아 데이터를 불러오는 중...</p>
        </div>
      );
    }

    switch (activeSection) {
      case 'home':
        return (
          <Hero
            principles={websiteData.homePrinciples}
            onNavigate={setActiveSection}
            heroTitle={websiteData.heroTitle}
            heroDescription={websiteData.heroDescription}
          />
        );
      case 'representative':
        return (
          <Representative
            representative={websiteData.representative}
            principles={websiteData.homePrinciples}
            onNavigate={setActiveSection}
          />
        );
      case 'services':
        return (
          <Services
            onNavigate={setActiveSection}
            services={websiteData.services}
            expertise={websiteData.expertise}
            processes={websiteData.processes}
          />
        );
      default:
        return (
          <Hero
            principles={websiteData.homePrinciples}
            onNavigate={setActiveSection}
            heroTitle={websiteData.heroTitle}
            heroDescription={websiteData.heroDescription}
          />
        );
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-stone-50 selection:bg-stone-200 selection:text-stone-900 font-sans">
      {renderThemeStyles()}
      
      {/* Header & Nav */}
      <Navbar
        activeSection={activeSection}
        setActiveSection={setActiveSection}
      />

      {/* Main Content Pane */}
      <main className="flex-grow">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeSection}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.3 }}
          >
            {renderContent()}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Footer */}
      <Footer
        onNavigate={setActiveSection}
      />

    </div>
  );
}
