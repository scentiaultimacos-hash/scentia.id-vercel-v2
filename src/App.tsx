/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  Product,
  ShowcaseItem,
  ScentFamily,
  PartnerLogo,
  PartnerProduct,
  FaqItem,
  SiteSettings,
  SiteThemeId
} from './types';
import {
  fetchProducts,
  fetchShowcaseItems,
  fetchScentFamilies,
  fetchPartners,
  fetchFaqs,
  fetchSettings
} from './lib/supabase';
import {
  DEFAULT_PRODUCTS,
  DEFAULT_SHOWCASE_ITEMS,
  DEFAULT_FAMILIES,
  DEFAULT_PARTNERS,
  DEFAULT_FAQS,
  DEFAULT_SETTINGS,
  THEME_OPTIONS
} from './lib/constants';

import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { StatsPabrik } from './components/StatsPabrik';
import { MarqueeLogos } from './components/MarqueeLogos';
import { LayananSection } from './components/LayananSection';
import { KatalogSection } from './components/KatalogSection';
import { ShowcaseSection } from './components/ShowcaseSection';
import { SimulasiSection } from './components/SimulasiSection';
import { AromaSection } from './components/AromaSection';
import { LabSection } from './components/LabSection';
import { PartnerSection } from './components/PartnerSection';
import { FaqSection } from './components/FaqSection';
import { ContactSection } from './components/ContactSection';
import { Footer } from './components/Footer';

import { SampleModal } from './components/SampleModal';
import { InquiryModal } from './components/InquiryModal';
import { PartnerDetailModal } from './components/PartnerDetailModal';
import { LightboxModal } from './components/LightboxModal';
import { AdminHubModal } from './components/AdminHubModal';
import { WhatsAppFloat } from './components/WhatsAppFloat';

export default function App() {
  // Theme State (putih-bersih, produksi, bunga, profesional, gedung, laboratorium)
  const [currentTheme, setCurrentTheme] = useState<SiteThemeId>(() => {
    try {
      const saved = localStorage.getItem('scentia_site_theme');
      if (saved && THEME_OPTIONS.some((t) => t.id === saved)) {
        return saved as SiteThemeId;
      }
    } catch {}
    return (DEFAULT_SETTINGS.theme as SiteThemeId) || 'putih-bersih';
  });

  // Application State
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SETTINGS);
  const [products, setProducts] = useState<Product[]>(DEFAULT_PRODUCTS);
  
  // Showcase Items with localStorage persistence
  const [showcaseItems, setShowcaseItems] = useState<ShowcaseItem[]>(() => {
    try {
      const cached = localStorage.getItem('scentia_showcase_items_v2');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {}
    return DEFAULT_SHOWCASE_ITEMS;
  });

  const [families, setFamilies] = useState<ScentFamily[]>(DEFAULT_FAMILIES);
  const [partners, setPartners] = useState<PartnerLogo[]>(DEFAULT_PARTNERS);
  const [faqs, setFaqs] = useState<FaqItem[]>(DEFAULT_FAQS);
  const [activeSection, setActiveSection] = useState<string>('home');

  // Modal Control State
  const [sampleModalOpen, setSampleModalOpen] = useState(false);
  const [selectedProductForSample, setSelectedProductForSample] = useState<Product | null>(null);
  const [selectedFamilyForSample, setSelectedFamilyForSample] = useState<string | null>(null);

  const [inquiryModalOpen, setInquiryModalOpen] = useState(false);
  const [selectedInquiryItem, setSelectedInquiryItem] = useState<ShowcaseItem | null>(null);

  const [partnerModalOpen, setPartnerModalOpen] = useState(false);
  const [selectedPartner, setSelectedPartner] = useState<PartnerLogo | null>(null);

  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxProducts, setLightboxProducts] = useState<PartnerProduct[]>([]);
  const [lightboxIndex, setLightboxIndex] = useState(0);

  const [adminModalOpen, setAdminModalOpen] = useState(false);
  const [adminInitialTab, setAdminInitialTab] = useState<'images' | 'theme' | 'branding' | 'inbox' | 'db'>('images');

  const handleOpenAdmin = (tab: 'images' | 'theme' | 'branding' | 'inbox' | 'db' = 'images') => {
    setAdminInitialTab(tab);
    setAdminModalOpen(true);
  };

  const handleSelectTheme = (newTheme: SiteThemeId) => {
    setCurrentTheme(newTheme);
    try {
      localStorage.setItem('scentia_site_theme', newTheme);
    } catch {}
  };

  const handleUpdateShowcaseItems = (newItems: ShowcaseItem[]) => {
    setShowcaseItems(newItems);
    try {
      localStorage.setItem('scentia_showcase_items_v2', JSON.stringify(newItems));
    } catch {}
  };

  // Stealth Access for the Website Owner:
  // 1. Keyboard shortcut: Ctrl + Shift + A (or Cmd + Shift + A on Mac)
  // 2. URL hash: visiting #admin or #admin-theme or #admin-images
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === 'A' || e.key === 'a')) {
        e.preventDefault();
        handleOpenAdmin('images');
      }
    };

    const handleHashCheck = () => {
      const hash = window.location.hash.toLowerCase();
      if (hash === '#admin' || hash === '#adminhub') {
        handleOpenAdmin('images');
      } else if (hash === '#admin-theme' || hash === '#tema') {
        handleOpenAdmin('theme');
      } else if (hash === '#admin-images' || hash === '#gambar') {
        handleOpenAdmin('images');
      }
    };

    handleHashCheck();

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('hashchange', handleHashCheck);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('hashchange', handleHashCheck);
    };
  }, []);

  // Initial Data Fetching from Supabase
  useEffect(() => {
    async function loadInitialData() {
      try {
        const [
          fetchedSettings,
          fetchedProducts,
          fetchedShowcase,
          fetchedFamilies,
          fetchedPartners,
          fetchedFaqs
        ] = await Promise.all([
          fetchSettings(),
          fetchProducts(),
          fetchShowcaseItems(),
          fetchScentFamilies(),
          fetchPartners(),
          fetchFaqs()
        ]);

        if (fetchedSettings) setSettings(fetchedSettings);
        if (fetchedProducts?.length) setProducts(fetchedProducts);
        // Only override showcase if local cache wasn't modified
        if (fetchedShowcase?.length && !localStorage.getItem('scentia_showcase_items_v2')) {
          setShowcaseItems(fetchedShowcase);
        }
        if (fetchedFamilies?.length) setFamilies(fetchedFamilies);
        if (fetchedPartners?.length) setPartners(fetchedPartners);
        if (fetchedFaqs?.length) {
          const moqAnswer = DEFAULT_FAQS.find((faq) => faq.question.includes('(MOQ)'))?.answer;
          setFaqs(fetchedFaqs.map((faq) =>
            faq.question.toLowerCase().includes('moq') && moqAnswer
              ? { ...faq, answer: moqAnswer }
              : faq
          ));
        }
      } catch (err) {
        console.warn('Initial data load completed with default datasets:', err);
      }
    }

    loadInitialData();
  }, []);

  // Intersection Observer for Navigation Spy
  useEffect(() => {
    const sectionIds = [
      'home',
      'pabrik',
      'layanan',
      'katalog',
      'showcase',
      'simulasi',
      'aroma',
      'lab',
      'portofolio',
      'faq',
      'kontak'
    ];

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActiveSection(entry.target.id);
          }
        });
      },
      { rootMargin: '-40% 0px -50% 0px', threshold: 0 }
    );

    sectionIds.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, []);

  // Handlers
  const handleOpenSample = (productOrFamily?: Product | string) => {
    if (typeof productOrFamily === 'string') {
      setSelectedFamilyForSample(productOrFamily);
      setSelectedProductForSample(null);
    } else if (productOrFamily) {
      setSelectedProductForSample(productOrFamily);
      setSelectedFamilyForSample(null);
    } else {
      setSelectedProductForSample(null);
      setSelectedFamilyForSample(null);
    }
    setSampleModalOpen(true);
  };

  const handleOpenInquiry = (item: ShowcaseItem) => {
    setSelectedInquiryItem(item);
    setInquiryModalOpen(true);
  };

  const handleOpenPartnerModal = (partner: PartnerLogo) => {
    setSelectedPartner(partner);
    setPartnerModalOpen(true);
  };

  const handleOpenLightbox = (prods: PartnerProduct[], index: number) => {
    setLightboxProducts(prods);
    setLightboxIndex(index);
    setLightboxOpen(true);
  };

  const handleNavigateToShowcase = () => {
    const el = document.getElementById('showcase');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

function getThemeStyles(theme: SiteThemeId) {
  switch (theme) {
    case 'putih-bersih':
      return {
        wrapperClass: 'bg-white text-[#1C1A17]',
        ambientOverlay: (
          <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden opacity-30">
            <div className="absolute top-0 right-0 w-[550px] h-[550px] bg-gradient-to-br from-[#FAF5EE] to-transparent rounded-full blur-3xl" />
            <div className="absolute bottom-1/3 left-0 w-[450px] h-[450px] bg-gradient-to-tr from-[#FCFAF7] to-transparent rounded-full blur-2xl" />
          </div>
        )
      };
    case 'produksi':
      return {
        wrapperClass: 'bg-[#F7F4EE] text-[#1C1A17]',
        ambientOverlay: (
          <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden opacity-25">
            <div
              className="absolute inset-0"
              style={{
                backgroundImage: `radial-gradient(#8C6E3A 0.8px, transparent 0.8px)`,
                backgroundSize: '28px 28px'
              }}
            />
            <div className="absolute top-1/4 right-10 w-[400px] h-[400px] bg-[#B08D4F]/10 rounded-full blur-3xl" />
          </div>
        )
      };
    case 'bunga':
      return {
        wrapperClass: 'bg-[#FCF8F7] text-[#1C1A17]',
        ambientOverlay: (
          <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden opacity-35">
            <div className="absolute top-0 left-1/4 w-[600px] h-[600px] bg-gradient-to-br from-[#FCEBEF]/70 to-transparent rounded-full blur-3xl" />
            <div className="absolute bottom-1/4 right-0 w-[500px] h-[500px] bg-gradient-to-tl from-[#F7EAE8]/80 to-transparent rounded-full blur-3xl" />
            <svg className="absolute -top-10 -right-10 w-96 h-96 text-[#BE6E7D]/10" viewBox="0 0 100 100" fill="currentColor">
              <path d="M50 0 C60 25 75 40 100 50 C75 60 60 75 50 100 C40 75 25 60 0 50 C25 40 40 25 50 0 Z" />
            </svg>
          </div>
        )
      };
    case 'profesional':
      return {
        wrapperClass: 'bg-[#F8FAFC] text-[#1C1A17]',
        ambientOverlay: (
          <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden opacity-30">
            <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-gradient-to-b from-[#0F172A]/5 to-transparent rounded-full blur-3xl" />
            <div className="absolute bottom-10 left-10 w-[400px] h-[400px] bg-[#D4B875]/10 rounded-full blur-3xl" />
          </div>
        )
      };
    case 'gedung':
      return {
        wrapperClass: 'bg-[#F6F7F9] text-[#1C1A17]',
        ambientOverlay: (
          <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden opacity-25">
            <div
              className="absolute inset-0"
              style={{
                backgroundImage: 'linear-gradient(to right, #475569 1px, transparent 1px), linear-gradient(to bottom, #475569 1px, transparent 1px)',
                backgroundSize: '36px 36px',
                opacity: 0.05
              }}
            />
            <div className="absolute top-1/3 right-1/4 w-[500px] h-[500px] bg-[#334155]/5 rounded-full blur-3xl" />
          </div>
        )
      };
    case 'laboratorium':
      return {
        wrapperClass: 'bg-[#F1F8F9] text-[#1C1A17]',
        ambientOverlay: (
          <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden opacity-30">
            <div className="absolute top-10 left-1/3 w-[500px] h-[500px] bg-gradient-to-br from-[#06B6D4]/10 to-transparent rounded-full blur-3xl" />
            <div className="absolute bottom-1/4 right-10 w-[450px] h-[450px] bg-gradient-to-tl from-[#0E7490]/10 to-transparent rounded-full blur-3xl" />
            <div
              className="absolute inset-0"
              style={{
                backgroundImage: 'radial-gradient(#0E7490 0.8px, transparent 0.8px)',
                backgroundSize: '24px 24px',
                opacity: 0.07
              }}
            />
          </div>
        )
      };
    default:
      return {
        wrapperClass: 'bg-white text-[#1C1A17]',
        ambientOverlay: null
      };
  }
}

  const themeStyles = getThemeStyles(currentTheme);

  return (
    <div className={`min-h-screen flex flex-col relative transition-colors duration-500 ${themeStyles.wrapperClass}`}>
      
      {/* Dynamic Theme Atmospheric Overlay */}
      {themeStyles.ambientOverlay}

      {/* 1. Header & Navigation */}
      <Navbar
        settings={settings}
        onOpenSample={() => handleOpenSample()}
        onOpenAdmin={() => handleOpenAdmin('images')}
        activeSection={activeSection}
      />

      {/* 2. Hero Section */}
      <Hero
        settings={settings}
        onOpenSample={() => handleOpenSample()}
      />

      {/* 3. Factory Capabilities & Credentials */}
      <StatsPabrik
        settings={settings}
        onOpenSample={() => handleOpenSample()}
      />

      {/* 4. Client Brand Marquee */}
      <MarqueeLogos
        partners={partners}
        onSelectPartner={handleOpenPartnerModal}
      />

      {/* 5. Service Pillars */}
      <LayananSection
        onOpenSample={() => handleOpenSample()}
      />

      {/* 6. Product Catalog */}
      <KatalogSection
        products={products}
        onOpenSample={handleOpenSample}
        onNavigateToShowcase={handleNavigateToShowcase}
      />

      {/* 7. Showcase (Botol, Kemasan, Sticker) */}
      <ShowcaseSection
        items={showcaseItems}
        onOpenInquiry={handleOpenInquiry}
      />

      {/* 8. Cost Estimator & Brief Builder */}
      <SimulasiSection
        whatsappNumber={settings.whatsapp}
      />

      {/* 9. Scent Quiz & Raw Notes Explorer */}
      <AromaSection
        families={families}
        onOpenSample={(fam) => handleOpenSample(fam)}
        whatsappNumber={settings.whatsapp}
      />

      {/* 10. Laboratory & 4-Step Production Sequence */}
      <LabSection />

      {/* 11. Client Brand Partners Portfolio */}
      <PartnerSection
        partners={partners}
        onSelectPartner={handleOpenPartnerModal}
      />

      {/* 12. Frequently Asked Questions */}
      <FaqSection
        faqs={faqs}
        whatsappNumber={settings.whatsapp}
      />

      {/* 13. Direct Contact & Office Location */}
      <ContactSection
        settings={settings}
      />

      {/* 14. Footer with Sitemap and Legal Entity Details */}
      <Footer
        settings={settings}
        onOpenAdmin={() => handleOpenAdmin('images')}
      />

      {/* Floating WhatsApp Action Button */}
      <WhatsAppFloat
        whatsappNumber={settings.whatsapp}
      />

      {/* Interactive Modals */}
      <SampleModal
        isOpen={sampleModalOpen}
        onClose={() => setSampleModalOpen(false)}
        selectedProduct={selectedProductForSample}
        selectedFamily={selectedFamilyForSample}
        whatsappNumber={settings.whatsapp}
      />

      <InquiryModal
        item={selectedInquiryItem}
        isOpen={inquiryModalOpen}
        onClose={() => setInquiryModalOpen(false)}
        whatsappNumber={settings.whatsapp}
      />

      <PartnerDetailModal
        partner={selectedPartner}
        isOpen={partnerModalOpen}
        onClose={() => setPartnerModalOpen(false)}
        onOpenLightbox={handleOpenLightbox}
      />

      <LightboxModal
        products={lightboxProducts}
        initialIndex={lightboxIndex}
        isOpen={lightboxOpen}
        onClose={() => setLightboxOpen(false)}
      />

      <AdminHubModal
        isOpen={adminModalOpen}
        onClose={() => setAdminModalOpen(false)}
        settings={settings}
        onUpdateSettings={(newSt) => setSettings(newSt)}
        showcaseItems={showcaseItems}
        onUpdateShowcaseItems={handleUpdateShowcaseItems}
        currentTheme={currentTheme}
        onSelectTheme={handleSelectTheme}
        initialTab={adminInitialTab}
      />

    </div>
  );
}
