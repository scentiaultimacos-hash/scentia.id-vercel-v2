import React, { useState, useEffect, useRef } from 'react';
import { supabase } from '../lib/supabase';
import { SiteSettings, ShowcaseItem, SiteThemeId } from '../types';
import { THEME_OPTIONS, PRESET_SHOWCASE_IMAGES } from '../lib/constants';
import {
  X,
  Lock,
  Database,
  CheckCircle2,
  AlertCircle,
  Inbox,
  Settings,
  ExternalLink,
  PlusCircle,
  Save,
  LogOut,
  RefreshCw,
  Phone,
  Image as ImageIcon,
  Palette,
  Trash2,
  Plus,
  Search,
  Upload,
  Check,
  Sparkles,
  Info
} from 'lucide-react';

interface AdminHubModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: SiteSettings;
  onUpdateSettings: (newSettings: SiteSettings) => void;
  showcaseItems: ShowcaseItem[];
  onUpdateShowcaseItems: (items: ShowcaseItem[]) => void;
  currentTheme: SiteThemeId;
  onSelectTheme: (theme: SiteThemeId) => void;
  initialTab?: 'images' | 'theme' | 'branding' | 'inbox' | 'db';
}

export const AdminHubModal: React.FC<AdminHubModalProps> = ({
  isOpen,
  onClose,
  settings,
  onUpdateSettings,
  showcaseItems,
  onUpdateShowcaseItems,
  currentTheme,
  onSelectTheme,
  initialTab = 'images'
}) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');
  const [activeTab, setActiveTab] = useState<'images' | 'theme' | 'branding' | 'inbox' | 'db'>(initialTab);

  // DB Health Status State
  const [checkingDb, setCheckingDb] = useState(false);
  const [dbStatus, setDbStatus] = useState<Record<string, { ok: boolean; message: string }>>({});

  // Inbox State
  const [sampleRequests, setSampleRequests] = useState<any[]>([]);
  const [briefs, setBriefs] = useState<any[]>([]);
  const [loadingInbox, setLoadingInbox] = useState(false);

  // Branding Form State
  const [formSettings, setFormSettings] = useState<SiteSettings>(settings);
  const [savingSettings, setSavingSettings] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // IMAGE & SHOWCASE STATE
  const [imageCategoryFilter, setImageCategoryFilter] = useState<'all' | 'botol' | 'kemasan' | 'sticker'>('all');
  const [imageSearchQuery, setImageSearchQuery] = useState('');
  const [isAddFormOpen, setIsAddFormOpen] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<ShowcaseItem | null>(null);
  const [showPresetGallery, setShowPresetGallery] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // New Image Form State
  const [newItemType, setNewItemType] = useState<'botol' | 'kemasan' | 'sticker'>('botol');
  const [newItemName, setNewItemName] = useState('');
  const [newItemCategory, setNewItemCategory] = useState('');
  const [newItemSize, setNewItemSize] = useState('50 ml');
  const [newItemMaterial, setNewItemMaterial] = useState('');
  const [newItemDescription, setNewItemDescription] = useState('');
  const [newItemImageUrl, setNewItemImageUrl] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setFormSettings(settings);
  }, [settings]);

  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);

  useEffect(() => {
    if (isOpen && isAuthenticated) {
      checkDatabase();
      loadInbox();
    }
  }, [isOpen, isAuthenticated]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 3500);
  };

  if (!isOpen) return null;

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (pinInput === '1234' || pinInput.toLowerCase() === 'admin') {
      setIsAuthenticated(true);
      setPinError('');
    } else {
      setPinError('PIN / Password salah. Masukkan 1234 atau hubungi developer.');
    }
  };

  const checkDatabase = async () => {
    setCheckingDb(true);
    const results: Record<string, { ok: boolean; message: string }> = {};

    const testTable = async (tableName: string) => {
      try {
        const { error } = await supabase.from(tableName).select('id').limit(1);
        if (error) {
          results[tableName] = { ok: false, message: error.message };
        } else {
          results[tableName] = { ok: true, message: 'Tabel terhubung normal' };
        }
      } catch (err: any) {
        results[tableName] = { ok: false, message: err.message || 'Koneksi gagal' };
      }
    };

    await Promise.all([
      testTable('catalog_products'),
      testTable('catalog_items'),
      testTable('portfolio_logos'),
      testTable('partner_products'),
      testTable('scent_families'),
      testTable('sample_requests'),
      testTable('briefs')
    ]);

    setDbStatus(results);
    setCheckingDb(false);
  };

  const loadInbox = async () => {
    setLoadingInbox(true);
    try {
      const { data: samples } = await supabase
        .from('sample_requests')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(10);
      setSampleRequests(samples || []);

      const { data: briefData } = await supabase
        .from('briefs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(10);
      setBriefs(briefData || []);
    } catch {
      setSampleRequests([]);
      setBriefs([]);
    }
    setLoadingInbox(false);
  };

  const handleSaveBranding = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    setSaveSuccess(false);

    try {
      const entries = [
        ['brand_name', formSettings.brand_name],
        ['brand_tagline', formSettings.brand_tagline],
        ['whatsapp', formSettings.whatsapp],
        ['email', formSettings.email],
        ['address', formSettings.address],
        ['hours', formSettings.hours],
        ['kingparfum_name', formSettings.kingparfum_name],
        ['kingparfum_capacity', formSettings.kingparfum_capacity],
        ['kingparfum_capacity_unit', formSettings.kingparfum_capacity_unit],
        ['kingparfum_year', formSettings.kingparfum_year],
        ['kingparfum_batches', formSettings.kingparfum_batches],
        ['kingparfum_certifications', formSettings.kingparfum_certifications],
        ['kingparfum_factory_address', formSettings.kingparfum_factory_address]
      ];

      for (const [key, value] of entries) {
        await supabase.from('settings').upsert({ key, value }, { onConflict: 'key' });
      }

      onUpdateSettings(formSettings);
      setSaveSuccess(true);
      showToast('Pengaturan branding berhasil disimpan!');
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err) {
      console.warn('Error saving settings to supabase:', err);
      onUpdateSettings(formSettings);
      setSaveSuccess(true);
      showToast('Pengaturan branding disimpan secara lokal!');
    }
    setSavingSettings(false);
  };

  // IMAGE MANAGEMENT HANDLERS
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      alert('Ukuran file terlalu besar! Silakan pilih file gambar di bawah 5MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      if (typeof event.target?.result === 'string') {
        setNewItemImageUrl(event.target.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSelectPreset = (preset: Omit<ShowcaseItem, 'id'>) => {
    setNewItemType(preset.item_type);
    setNewItemName(preset.name);
    setNewItemCategory(preset.category);
    setNewItemSize(preset.size);
    setNewItemMaterial(preset.material);
    setNewItemDescription(preset.description);
    setNewItemImageUrl(preset.image_url || '');
    setShowPresetGallery(false);
    setIsAddFormOpen(true);
    showToast(`Preset "${preset.name}" berhasil dipilih!`);
  };

  const handleAddImageItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItemName.trim()) {
      alert('Silakan masukkan nama atau judul item.');
      return;
    }

    const newItem: ShowcaseItem = {
      id: Date.now(),
      item_type: newItemType,
      name: newItemName.trim(),
      category: newItemCategory.trim() || (newItemType === 'botol' ? 'Botol Kaca' : newItemType === 'kemasan' ? 'Box Kemasan' : 'Label Sticker'),
      size: newItemSize.trim() || 'Standar',
      material: newItemMaterial.trim() || 'Material Premium',
      description: newItemDescription.trim() || 'Material kemasan eksklusif standar ekspor dari King Parfum Indonesia.',
      image_url: newItemImageUrl.trim() || 'https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?auto=format&fit=crop&w=600&q=80',
      active: true,
      sort_order: showcaseItems.length + 1
    };

    const updated = [newItem, ...showcaseItems];
    onUpdateShowcaseItems(updated);
    try {
      localStorage.setItem('scentia_showcase_items_v2', JSON.stringify(updated));
    } catch (err) {
      console.warn('Could not cache to localStorage:', err);
    }

    // Reset form
    setNewItemName('');
    setNewItemCategory('');
    setNewItemMaterial('');
    setNewItemDescription('');
    setNewItemImageUrl('');
    setIsAddFormOpen(false);
    showToast(`Gambar "${newItem.name}" berhasil ditambahkan ke katalog!`);
  };

  const handleDeleteItem = (id: number) => {
    const target = showcaseItems.find((i) => i.id === id);
    const updated = showcaseItems.filter((i) => i.id !== id);
    onUpdateShowcaseItems(updated);
    try {
      localStorage.setItem('scentia_showcase_items_v2', JSON.stringify(updated));
    } catch (err) {
      console.warn('Could not update localStorage:', err);
    }
    setItemToDelete(null);
    showToast(`Gambar "${target?.name || 'Item'}" berhasil dihapus.`);
  };

  const handleAddAllPresets = () => {
    const existingNames = new Set(showcaseItems.map((i) => i.name.toLowerCase()));
    const newItemsToAdd: ShowcaseItem[] = [];

    PRESET_SHOWCASE_IMAGES.forEach((preset, idx) => {
      if (!existingNames.has(preset.name.toLowerCase())) {
        newItemsToAdd.push({
          ...preset,
          id: Date.now() + idx,
          active: true,
          sort_order: showcaseItems.length + idx + 1
        });
      }
    });

    if (newItemsToAdd.length === 0) {
      showToast('Semua gambar preset sudah ada dalam katalog Anda.');
      return;
    }

    const updated = [...newItemsToAdd, ...showcaseItems];
    onUpdateShowcaseItems(updated);
    try {
      localStorage.setItem('scentia_showcase_items_v2', JSON.stringify(updated));
    } catch (err) {
      console.warn('Could not cache to localStorage:', err);
    }
    showToast(`${newItemsToAdd.length} gambar preset premium berhasil ditambahkan!`);
  };

  // Filtered Showcase Items
  const filteredShowcaseItems = showcaseItems.filter((item) => {
    const matchesCategory = imageCategoryFilter === 'all' || item.item_type === imageCategoryFilter;
    const matchesSearch =
      !imageSearchQuery ||
      item.name.toLowerCase().includes(imageSearchQuery.toLowerCase()) ||
      item.category.toLowerCase().includes(imageSearchQuery.toLowerCase()) ||
      item.material.toLowerCase().includes(imageSearchQuery.toLowerCase()) ||
      item.size.toLowerCase().includes(imageSearchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-md transition-opacity">
      <div
        className="w-full max-w-5xl bg-white rounded-3xl shadow-2xl border border-[#E7E1D8] max-h-[94vh] flex flex-col overflow-hidden text-left relative"
        role="dialog"
        aria-modal="true"
      >
        {/* Toast Alert */}
        {toastMessage && (
          <div className="absolute top-4 left-1/2 -translate-x-1/2 z-50 bg-[#1C1A17] text-white px-5 py-2.5 rounded-full shadow-2xl border border-[#D4B875] text-xs font-semibold flex items-center gap-2 animate-bounce">
            <CheckCircle2 className="w-4 h-4 text-[#D4B875]" />
            <span>{toastMessage}</span>
          </div>
        )}

        {/* Top Header */}
        <div className="p-5 sm:p-6 bg-gradient-to-r from-[#1C1A17] via-[#2A2318] to-[#1C1A17] text-white flex items-center justify-between border-b border-white/10 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#D4B875] to-[#B08D4F] text-[#1C1A17] flex items-center justify-center font-bold text-lg shadow-md">
              ⚙️
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-serif font-bold text-lg sm:text-xl text-white">
                  Admin Control Portal
                </h3>
                <span className="text-[10px] bg-[#D4B875]/20 text-[#D4B875] border border-[#D4B875]/40 px-2 py-0.5 rounded-full font-semibold">
                  Versi 2.4
                </span>
              </div>
              <p className="text-xs text-[#D4B875]">
                {settings.brand_name || 'Scentia Ultimacos'} · {settings.kingparfum_name || 'King Parfum Indonesia'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {isAuthenticated && (
              <button
                onClick={() => setIsAuthenticated(false)}
                className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold text-[#F7F4EE] flex items-center gap-1 cursor-pointer transition-colors"
                title="Kunci kembali portal"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Kunci</span>
              </button>
            )}
            <button
              onClick={onClose}
              className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
              aria-label="Tutup"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* AUTHENTICATION VIEW */}
        {!isAuthenticated ? (
          <div className="p-8 sm:p-12 max-w-md mx-auto text-center space-y-6 flex-1 flex flex-col justify-center">
            <div className="w-16 h-16 rounded-2xl bg-[#F7F4EE] text-[#8C6E3A] border border-[#E7E1D8] flex items-center justify-center mx-auto shadow-sm">
              <Lock className="w-8 h-8" />
            </div>
            <div>
              <h4 className="font-serif font-bold text-2xl text-[#1C1A17]">
                Verifikasi Hak Akses Admin
              </h4>
              <p className="text-xs sm:text-sm text-[#57524A] mt-1.5">
                Masukkan PIN Pengelola untuk menambah/menghapus gambar katalog, mengganti tema background, dan melihat inbox.
              </p>
            </div>

            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <input
                  type="password"
                  required
                  autoFocus
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value)}
                  placeholder="Masukkan PIN (Default: 1234)"
                  className="w-full px-4 py-3 text-center text-lg font-mono rounded-xl border border-[#E7E1D8] focus:border-[#B08D4F] focus:outline-none tracking-widest bg-white"
                />
                {pinError && (
                  <p className="text-xs text-red-600 font-semibold mt-2">{pinError}</p>
                )}
              </div>

              <button
                type="submit"
                className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#D4B875] to-[#B08D4F] text-[#1C1A17] font-semibold text-sm shadow-md hover:shadow-lg transition-all cursor-pointer"
              >
                Buka Portal Admin
              </button>
            </form>

            <div className="pt-2 text-xs text-[#8A8378] bg-[#F7F4EE] p-3 rounded-xl border border-[#E7E1D8]">
              💡 <em>PIN bawaan pengelola konten: <strong>1234</strong> atau <strong>admin</strong></em>
            </div>
          </div>
        ) : (
          /* AUTHENTICATED TABS & PANELS */
          <div className="flex-1 overflow-y-auto flex flex-col">
            {/* Tab Bar */}
            <div className="flex items-center gap-1.5 p-3 sm:p-4 bg-[#F7F4EE] border-b border-[#E7E1D8] shrink-0 overflow-x-auto">
              
              {/* TAB 1: KELOLA GAMBAR */}
              <button
                onClick={() => setActiveTab('images')}
                className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                  activeTab === 'images'
                    ? 'bg-[#1C1A17] text-white shadow-sm ring-2 ring-[#B08D4F]/30'
                    : 'bg-white text-[#57524A] hover:text-[#1C1A17] hover:bg-white/80'
                }`}
              >
                <ImageIcon className="w-4 h-4 text-[#D4B875]" />
                <span>Kelola Gambar &amp; Katalog</span>
                <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-white/20 ml-0.5">
                  {showcaseItems.length}
                </span>
              </button>

              {/* TAB 2: TEMA TAMPILAN */}
              <button
                onClick={() => setActiveTab('theme')}
                className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                  activeTab === 'theme'
                    ? 'bg-[#1C1A17] text-white shadow-sm ring-2 ring-[#B08D4F]/30'
                    : 'bg-white text-[#57524A] hover:text-[#1C1A17] hover:bg-white/80'
                }`}
              >
                <Palette className="w-4 h-4 text-[#D4B875]" />
                <span>Tema Tampilan</span>
                <span className="w-2 h-2 rounded-full bg-[#D4B875] animate-pulse" />
              </button>

              {/* TAB 3: BRANDING */}
              <button
                onClick={() => setActiveTab('branding')}
                className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                  activeTab === 'branding'
                    ? 'bg-[#1C1A17] text-white shadow-sm'
                    : 'bg-white text-[#57524A] hover:text-[#1C1A17]'
                }`}
              >
                <Settings className="w-4 h-4 text-[#D4B875]" />
                <span>Branding &amp; Kontak</span>
              </button>

              {/* TAB 4: INBOX */}
              <button
                onClick={() => setActiveTab('inbox')}
                className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                  activeTab === 'inbox'
                    ? 'bg-[#1C1A17] text-white shadow-sm'
                    : 'bg-white text-[#57524A] hover:text-[#1C1A17]'
                }`}
              >
                <Inbox className="w-4 h-4 text-[#D4B875]" />
                <span>Inbox Sampel</span>
              </button>

              {/* TAB 5: DATABASE */}
              <button
                onClick={() => setActiveTab('db')}
                className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                  activeTab === 'db'
                    ? 'bg-[#1C1A17] text-white shadow-sm'
                    : 'bg-white text-[#57524A] hover:text-[#1C1A17]'
                }`}
              >
                <Database className="w-4 h-4 text-[#D4B875]" />
                <span>Koneksi DB</span>
              </button>

              {/* Standalone admin pages links */}
              <div className="ml-auto hidden md:flex items-center gap-2 shrink-0">
                <a
                  href="/admin-showcase.html"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2.5 py-1.5 rounded-lg bg-white border border-[#E7E1D8] hover:border-[#B08D4F] text-xs font-semibold text-[#8C6E3A] flex items-center gap-1"
                >
                  <span>Admin Showcase</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>

            {/* Content Area */}
            <div className="p-5 sm:p-7 flex-1 overflow-y-auto">
              
              {/* ============================================================ */}
              {/* TAB 1: KELOLA GAMBAR & SHOWCASE (TAMBAH & HAPUS GAMBAR)      */}
              {/* ============================================================ */}
              {activeTab === 'images' && (
                <div className="space-y-6">
                  
                  {/* Header & Main Actions */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#E7E1D8]">
                    <div>
                      <h4 className="font-serif font-bold text-xl text-[#1C1A17] flex items-center gap-2">
                        <span>Manajemen Gambar &amp; Showcase Kemasan</span>
                      </h4>
                      <p className="text-xs text-[#57524A] mt-0.5">
                        Tambah gambar botol, kemasan box, dan stiker label, atau hapus item yang sudah tidak tersedia.
                      </p>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                      <button
                        onClick={() => setShowPresetGallery(!showPresetGallery)}
                        className="px-3.5 py-2 rounded-xl bg-[#F7F4EE] border border-[#E7E1D8] hover:border-[#B08D4F] text-xs font-semibold text-[#1C1A17] flex items-center gap-1.5 cursor-pointer shadow-xs transition-colors"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-[#B08D4F]" />
                        <span>Pilih Preset Foto</span>
                      </button>

                      <button
                        onClick={() => setIsAddFormOpen(!isAddFormOpen)}
                        className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#D4B875] to-[#B08D4F] text-[#1C1A17] text-xs font-semibold flex items-center gap-1.5 shadow-md hover:shadow-lg cursor-pointer transition-all"
                      >
                        <Plus className="w-4 h-4" />
                        <span>{isAddFormOpen ? 'Tutup Form' : 'Tambah Gambar Baru'}</span>
                      </button>
                    </div>
                  </div>

                  {/* PRESET GALLERY PICKER MODAL/DRAWER */}
                  {showPresetGallery && (
                    <div className="p-5 rounded-2xl bg-gradient-to-br from-[#F7F4EE] to-[#EFEAE1] border border-[#D4B875]/40 space-y-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <strong className="text-sm font-semibold text-[#1C1A17] flex items-center gap-1.5">
                            <Sparkles className="w-4 h-4 text-[#B08D4F]" />
                            <span>Koleksi Foto Preset Kemasan &amp; Botol Siap Pakai</span>
                          </strong>
                          <p className="text-xs text-[#57524A]">
                            Klik salah satu foto di bawah untuk langsung mengisikan ke form tambah gambar.
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            onClick={handleAddAllPresets}
                            className="px-3 py-1.5 rounded-lg bg-[#1C1A17] text-white text-xs font-semibold hover:bg-black cursor-pointer shadow-xs"
                          >
                            + Tambahkan Semua Sekaligus
                          </button>
                          <button
                            onClick={() => setShowPresetGallery(false)}
                            className="w-7 h-7 rounded-lg bg-white/80 hover:bg-white text-[#57524A] flex items-center justify-center cursor-pointer"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 max-h-72 overflow-y-auto p-1">
                        {PRESET_SHOWCASE_IMAGES.map((preset, idx) => (
                          <div
                            key={idx}
                            onClick={() => handleSelectPreset(preset)}
                            className="bg-white rounded-xl border border-[#E7E1D8] p-2 hover:border-[#B08D4F] hover:shadow-md cursor-pointer transition-all flex flex-col group text-left"
                          >
                            <div className="aspect-square rounded-lg overflow-hidden bg-[#F7F4EE] mb-2 relative">
                              <img
                                src={preset.image_url || undefined}
                                alt={preset.name}
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                              />
                              <span className="absolute top-1 left-1 bg-black/70 text-white text-[9px] px-1.5 py-0.5 rounded font-mono uppercase">
                                {preset.item_type}
                              </span>
                            </div>
                            <span className="text-xs font-bold text-[#1C1A17] line-clamp-1 group-hover:text-[#8C6E3A]">
                              {preset.name}
                            </span>
                            <span className="text-[10px] text-[#8A8378] line-clamp-1">
                              {preset.category}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* FORM TAMBAH GAMBAR BARU */}
                  {isAddFormOpen && (
                    <form
                      onSubmit={handleAddImageItem}
                      className="p-5 sm:p-6 rounded-2xl bg-white border-2 border-[#D4B875] shadow-lg space-y-4 text-left"
                    >
                      <div className="flex items-center justify-between pb-3 border-b border-[#E7E1D8]">
                        <div className="flex items-center gap-2">
                          <PlusCircle className="w-5 h-5 text-[#B08D4F]" />
                          <h5 className="font-serif font-bold text-base text-[#1C1A17]">
                            Formulir Tambah Gambar Showcase / Katalog
                          </h5>
                        </div>
                        <button
                          type="button"
                          onClick={() => setIsAddFormOpen(false)}
                          className="text-xs text-[#8A8378] hover:text-[#1C1A17]"
                        >
                          Tutup
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        {/* 1. Tipe Item */}
                        <div>
                          <label className="block text-xs font-semibold uppercase tracking-wider text-[#8A8378] mb-1">
                            Jenis / Kategori Item *
                          </label>
                          <select
                            value={newItemType}
                            onChange={(e) => setNewItemType(e.target.value as any)}
                            className="w-full px-3 py-2.5 rounded-xl border border-[#E7E1D8] text-sm focus:border-[#B08D4F] focus:outline-none bg-white font-medium"
                          >
                            <option value="botol">🍾 Botol Kaca &amp; Spray Atomizer</option>
                            <option value="kemasan">📦 Kemasan Box, Tube &amp; Hardbox</option>
                            <option value="sticker">🏷️ Label Sticker &amp; Hot Stamping Foil</option>
                          </select>
                        </div>

                        {/* 2. Nama Item */}
                        <div>
                          <label className="block text-xs font-semibold uppercase tracking-wider text-[#8A8378] mb-1">
                            Nama / Judul Gambar *
                          </label>
                          <input
                            type="text"
                            required
                            placeholder="cth: Flint Glass Luxury 50 ml"
                            value={newItemName}
                            onChange={(e) => setNewItemName(e.target.value)}
                            className="w-full px-3 py-2.5 rounded-xl border border-[#E7E1D8] text-sm focus:border-[#B08D4F] focus:outline-none"
                          >
                          </input>
                        </div>

                        {/* 3. Sub-kategori / Badge */}
                        <div>
                          <label className="block text-xs font-semibold uppercase tracking-wider text-[#8A8378] mb-1">
                            Sub-Kategori / Badge Label
                          </label>
                          <input
                            type="text"
                            placeholder="cth: Kaca Bening Tebal, Hardbox Premium"
                            value={newItemCategory}
                            onChange={(e) => setNewItemCategory(e.target.value)}
                            className="w-full px-3 py-2.5 rounded-xl border border-[#E7E1D8] text-sm focus:border-[#B08D4F] focus:outline-none"
                          />
                        </div>

                        {/* 4. Ukuran */}
                        <div>
                          <label className="block text-xs font-semibold uppercase tracking-wider text-[#8A8378] mb-1">
                            Ukuran / Volume
                          </label>
                          <input
                            type="text"
                            placeholder="cth: 30 ml, 50 ml, 100 ml, Custom"
                            value={newItemSize}
                            onChange={(e) => setNewItemSize(e.target.value)}
                            className="w-full px-3 py-2.5 rounded-xl border border-[#E7E1D8] text-sm focus:border-[#B08D4F] focus:outline-none"
                          />
                        </div>

                        {/* 5. Material */}
                        <div>
                          <label className="block text-xs font-semibold uppercase tracking-wider text-[#8A8378] mb-1">
                            Spesifikasi Material / Bahan
                          </label>
                          <input
                            type="text"
                            placeholder="cth: Flint Glass + Gold Pump / Greyboard 1200gsm"
                            value={newItemMaterial}
                            onChange={(e) => setNewItemMaterial(e.target.value)}
                            className="w-full px-3 py-2.5 rounded-xl border border-[#E7E1D8] text-sm focus:border-[#B08D4F] focus:outline-none"
                          />
                        </div>

                        {/* 6. Deskripsi Singkat */}
                        <div>
                          <label className="block text-xs font-semibold uppercase tracking-wider text-[#8A8378] mb-1">
                            Deskripsi Singkat
                          </label>
                          <input
                            type="text"
                            placeholder="Keterangan keunggulan atau finishing..."
                            value={newItemDescription}
                            onChange={(e) => setNewItemDescription(e.target.value)}
                            className="w-full px-3 py-2.5 rounded-xl border border-[#E7E1D8] text-sm focus:border-[#B08D4F] focus:outline-none"
                          />
                        </div>
                      </div>

                      {/* Image Input & Preview Block */}
                      <div className="pt-2 border-t border-[#EFEAE1]">
                        <label className="block text-xs font-semibold uppercase tracking-wider text-[#8A8378] mb-2">
                          Foto / Gambar Item *
                        </label>
                        <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                          <div className="sm:col-span-8 space-y-2">
                            <input
                              type="url"
                              placeholder="Masukkan URL Gambar (https://...)"
                              value={newItemImageUrl}
                              onChange={(e) => setNewItemImageUrl(e.target.value)}
                              className="w-full px-3 py-2.5 rounded-xl border border-[#E7E1D8] text-sm focus:border-[#B08D4F] focus:outline-none"
                            />
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-[#8A8378]">atau</span>
                              <input
                                type="file"
                                accept="image/*"
                                ref={fileInputRef}
                                onChange={handleFileUpload}
                                className="hidden"
                              />
                              <button
                                type="button"
                                onClick={() => fileInputRef.current?.click()}
                                className="px-3 py-1.5 rounded-lg bg-[#F7F4EE] border border-[#E7E1D8] hover:border-[#B08D4F] text-xs font-semibold text-[#1C1A17] flex items-center gap-1 cursor-pointer"
                              >
                                <Upload className="w-3.5 h-3.5 text-[#B08D4F]" />
                                <span>Upload File dari Komputer / HP</span>
                              </button>
                            </div>
                          </div>

                          {/* Image Preview Box */}
                          <div className="sm:col-span-4 flex items-center gap-3">
                            <div className="w-20 h-20 rounded-xl bg-[#F7F4EE] border border-[#E7E1D8] overflow-hidden flex items-center justify-center shrink-0 relative">
                              {newItemImageUrl ? (
                                <img
                                  src={newItemImageUrl}
                                  alt="Preview"
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <ImageIcon className="w-6 h-6 text-[#8A8378]/50" />
                              )}
                            </div>
                            <div className="text-xs text-[#57524A]">
                              {newItemImageUrl ? (
                                <span className="text-emerald-600 font-semibold flex items-center gap-1">
                                  <Check className="w-3.5 h-3.5" />
                                  Gambar Siap
                                </span>
                              ) : (
                                <span className="text-[#8A8378]">Belum ada gambar terpilih</span>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Submit Button */}
                      <div className="pt-3 flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setIsAddFormOpen(false)}
                          className="px-4 py-2 rounded-xl border border-[#E7E1D8] text-xs font-semibold text-[#57524A] hover:bg-[#F7F4EE]"
                        >
                          Batal
                        </button>
                        <button
                          type="submit"
                          className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#D4B875] to-[#B08D4F] text-[#1C1A17] font-semibold text-xs sm:text-sm shadow-md hover:shadow-lg transition-all flex items-center gap-1.5 cursor-pointer"
                        >
                          <Plus className="w-4 h-4" />
                          <span>Simpan &amp; Tambahkan ke Website</span>
                        </button>
                      </div>
                    </form>
                  )}

                  {/* Filter & Search Bar */}
                  <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-[#F7F4EE] p-3 rounded-2xl border border-[#E7E1D8]">
                    {/* Category Filter Pills */}
                    <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto">
                      <button
                        onClick={() => setImageCategoryFilter('all')}
                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                          imageCategoryFilter === 'all'
                            ? 'bg-[#1C1A17] text-white shadow-xs'
                            : 'bg-white text-[#57524A] hover:text-[#1C1A17]'
                        }`}
                      >
                        Semua ({showcaseItems.length})
                      </button>

                      <button
                        onClick={() => setImageCategoryFilter('botol')}
                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                          imageCategoryFilter === 'botol'
                            ? 'bg-[#1C1A17] text-white shadow-xs'
                            : 'bg-white text-[#57524A] hover:text-[#1C1A17]'
                        }`}
                      >
                        🍾 Botol ({showcaseItems.filter((i) => i.item_type === 'botol').length})
                      </button>

                      <button
                        onClick={() => setImageCategoryFilter('kemasan')}
                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                          imageCategoryFilter === 'kemasan'
                            ? 'bg-[#1C1A17] text-white shadow-xs'
                            : 'bg-white text-[#57524A] hover:text-[#1C1A17]'
                        }`}
                      >
                        📦 Kemasan Box ({showcaseItems.filter((i) => i.item_type === 'kemasan').length})
                      </button>

                      <button
                        onClick={() => setImageCategoryFilter('sticker')}
                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                          imageCategoryFilter === 'sticker'
                            ? 'bg-[#1C1A17] text-white shadow-xs'
                            : 'bg-white text-[#57524A] hover:text-[#1C1A17]'
                        }`}
                      >
                        🏷️ Label Sticker ({showcaseItems.filter((i) => i.item_type === 'sticker').length})
                      </button>
                    </div>

                    {/* Search Input */}
                    <div className="relative w-full sm:w-64">
                      <Search className="w-3.5 h-3.5 text-[#8A8378] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        placeholder="Cari nama, bahan, ukuran..."
                        value={imageSearchQuery}
                        onChange={(e) => setImageSearchQuery(e.target.value)}
                        className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-[#E7E1D8] text-xs bg-white focus:border-[#B08D4F] focus:outline-none"
                      />
                    </div>
                  </div>

                  {/* GALLERY ITEMS GRID (DENGAN TOMBOL HAPUS) */}
                  {filteredShowcaseItems.length === 0 ? (
                    <div className="p-12 text-center rounded-2xl bg-[#F7F4EE] border border-dashed border-[#E7E1D8] space-y-3">
                      <ImageIcon className="w-10 h-10 text-[#8A8378] mx-auto opacity-50" />
                      <p className="text-sm font-semibold text-[#1C1A17]">
                        Tidak ada gambar yang sesuai dengan filter.
                      </p>
                      <button
                        onClick={() => setIsAddFormOpen(true)}
                        className="px-4 py-2 rounded-xl bg-[#1C1A17] text-white text-xs font-semibold"
                      >
                        + Tambah Gambar Pertama
                      </button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {filteredShowcaseItems.map((item) => (
                        <div
                          key={item.id}
                          className="bg-white rounded-2xl border border-[#E7E1D8] overflow-hidden hover:border-[#B08D4F] hover:shadow-md transition-all flex flex-col group relative"
                        >
                          {/* Image Thumbnail */}
                          <div className="aspect-video bg-[#F7F4EE] relative overflow-hidden flex items-center justify-center border-b border-[#E7E1D8]">
                            {item.image_url ? (
                              <img
                                src={item.image_url}
                                alt={item.name}
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                loading="lazy"
                              />
                            ) : (
                              <span className="font-serif text-2xl font-bold text-[#D4B875]">
                                {item.name.charAt(0)}
                              </span>
                            )}

                            {/* Type Pill */}
                            <span className="absolute top-2.5 left-2.5 bg-black/75 backdrop-blur-md text-white text-[10px] font-semibold px-2 py-0.5 rounded-full uppercase tracking-wider">
                              {item.item_type === 'botol' ? '🍾 Botol' : item.item_type === 'kemasan' ? '📦 Kemasan' : '🏷️ Label'}
                            </span>

                            {/* Delete Button on Image */}
                            <button
                              type="button"
                              onClick={() => setItemToDelete(item)}
                              title="Hapus gambar ini"
                              className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-red-600/90 hover:bg-red-700 text-white flex items-center justify-center shadow-md transition-all cursor-pointer hover:scale-110"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>

                          {/* Info Body */}
                          <div className="p-4 flex flex-col justify-between flex-1 space-y-2 text-left">
                            <div>
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[10px] bg-[#B08D4F]/10 text-[#8C6E3A] px-2 py-0.5 rounded-md font-semibold">
                                  {item.category}
                                </span>
                                <span className="text-[11px] text-[#8A8378]">
                                  {item.size}
                                </span>
                              </div>

                              <h5 className="font-serif font-bold text-sm text-[#1C1A17] mt-1.5 leading-snug group-hover:text-[#8C6E3A] transition-colors">
                                {item.name}
                              </h5>

                              {item.material && (
                                <p className="text-[11px] text-[#57524A] font-medium mt-1">
                                  Mat: {item.material}
                                </p>
                              )}

                              <p className="text-xs text-[#8A8378] line-clamp-2 mt-1">
                                {item.description}
                              </p>
                            </div>

                            {/* Actions Footer */}
                            <div className="pt-2 border-t border-[#EFEAE1] flex items-center justify-between">
                              <span className="text-[10px] text-[#8A8378] font-mono">
                                ID: {item.id}
                              </span>
                              <button
                                type="button"
                                onClick={() => setItemToDelete(item)}
                                className="text-xs font-semibold text-red-600 hover:text-red-700 flex items-center gap-1 cursor-pointer py-1 px-2 rounded-lg hover:bg-red-50 transition-colors"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>Hapus</span>
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* MODAL KONFIRMASI HAPUS */}
                  {itemToDelete && (
                    <div className="fixed inset-0 z-60 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
                      <div className="bg-white rounded-2xl max-w-sm w-full p-6 text-center space-y-4 shadow-2xl border border-red-200 animate-in fade-in zoom-in duration-150">
                        <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto">
                          <Trash2 className="w-6 h-6" />
                        </div>
                        <div>
                          <h5 className="font-serif font-bold text-lg text-[#1C1A17]">
                            Hapus Gambar Ini?
                          </h5>
                          <p className="text-xs text-[#57524A] mt-1">
                            Anda akan menghapus gambar <strong>"{itemToDelete.name}"</strong> dari katalog dan showcase website. Tindakan ini tidak dapat dibatalkan.
                          </p>
                        </div>
                        <div className="flex items-center justify-center gap-2 pt-2">
                          <button
                            type="button"
                            onClick={() => setItemToDelete(null)}
                            className="px-4 py-2 rounded-xl border border-[#E7E1D8] text-xs font-semibold text-[#57524A] hover:bg-[#F7F4EE]"
                          >
                            Batal
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteItem(itemToDelete.id)}
                            className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold shadow-md"
                          >
                            Ya, Hapus Sekarang
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                </div>
              )}

              {/* ============================================================ */}
              {/* TAB 2: TEMA TAMPILAN WEBSITE (THEME SELECTOR)                */}
              {/* ============================================================ */}
              {activeTab === 'theme' && (
                <div className="space-y-6">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E7E1D8]">
                    <div>
                      <h4 className="font-serif font-bold text-xl text-[#1C1A17] flex items-center gap-2">
                        <span>Pilihan Tema Tampilan Website</span>
                      </h4>
                      <p className="text-xs text-[#57524A] mt-0.5">
                        Pilih suasana visual dan palet warna background yang sesuai dengan karakter brand parfum Anda.
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-xs text-[#8A8378]">Tema Aktif:</span>
                      <span className="px-3 py-1 rounded-full bg-[#B08D4F]/15 text-[#8C6E3A] font-bold text-xs flex items-center gap-1.5 border border-[#B08D4F]/30">
                        <span>{THEME_OPTIONS.find((t) => t.id === currentTheme)?.icon || '🎨'}</span>
                        <span>{THEME_OPTIONS.find((t) => t.id === currentTheme)?.name || currentTheme}</span>
                      </span>
                    </div>
                  </div>

                  {/* Information banner */}
                  <div className="p-4 rounded-2xl bg-[#F7F4EE] border border-[#E7E1D8] flex items-start gap-3 text-xs text-[#57524A]">
                    <Info className="w-5 h-5 text-[#B08D4F] shrink-0 mt-0.5" />
                    <div>
                      <strong className="text-[#1C1A17] block font-semibold mb-0.5">
                        Bagaimana Tema Bekerja?
                      </strong>
                      <span>
                        Mengubah tema akan memperbarui warna background, tekstur atmosfer (grid pabrik, kelopak bunga, korporat gold, siluet arsitektural, atau clean-room lab), serta sentuhan kartu display di seluruh halaman website secara instan dan tersimpan otomatis.
                      </span>
                    </div>
                  </div>

                  {/* THEMES GRID */}
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                    {THEME_OPTIONS.map((theme) => {
                      const isSelected = currentTheme === theme.id;
                      return (
                        <div
                          key={theme.id}
                          onClick={() => {
                            onSelectTheme(theme.id);
                            try {
                              localStorage.setItem('scentia_site_theme', theme.id);
                            } catch (e) {
                              console.warn('Theme save error:', e);
                            }
                            showToast(`Tema "${theme.name}" berhasil diterapkan!`);
                          }}
                          className={`rounded-2xl border-2 transition-all p-5 flex flex-col justify-between cursor-pointer relative group text-left ${
                            isSelected
                              ? 'border-[#B08D4F] bg-white shadow-xl ring-4 ring-[#B08D4F]/15'
                              : 'border-[#E7E1D8] bg-white hover:border-[#D4B875] hover:shadow-md'
                          }`}
                        >
                          {/* Active Checkmark Pill */}
                          {isSelected && (
                            <div className="absolute -top-3 right-4 bg-[#B08D4F] text-white text-[11px] font-bold px-3 py-0.5 rounded-full shadow-md flex items-center gap-1">
                              <Check className="w-3.5 h-3.5 stroke-[3]" />
                              <span>Sedang Digunakan</span>
                            </div>
                          )}

                          <div>
                            {/* Header & Icon */}
                            <div className="flex items-start justify-between gap-3 mb-3">
                              <div className="w-12 h-12 rounded-2xl bg-[#F7F4EE] border border-[#E7E1D8] flex items-center justify-center text-2xl group-hover:scale-110 transition-transform shadow-xs">
                                {theme.icon}
                              </div>
                              <span className="text-[10px] font-bold uppercase tracking-wider bg-[#F7F4EE] text-[#8C6E3A] px-2.5 py-1 rounded-full border border-[#E7E1D8]">
                                {theme.badge}
                              </span>
                            </div>

                            <h5 className="font-serif font-bold text-base text-[#1C1A17] group-hover:text-[#8C6E3A] transition-colors">
                              {theme.name}
                            </h5>
                            <p className="text-xs font-semibold text-[#8C6E3A] mt-0.5">
                              {theme.tagline}
                            </p>

                            <p className="text-xs text-[#57524A] leading-relaxed mt-2.5 mb-4">
                              {theme.description}
                            </p>
                          </div>

                          {/* Mini Visual Preview Mockup */}
                          <div className="pt-3 border-t border-[#EFEAE1]">
                            <div
                              className="p-3 rounded-xl border border-[#E7E1D8] shadow-inner mb-3 text-left relative overflow-hidden"
                              style={{ backgroundColor: theme.previewBg }}
                            >
                              <div className="flex items-center gap-2 mb-1.5">
                                <span className="w-3 h-3 rounded-full" style={{ backgroundColor: theme.accentColor }} />
                                <span className="text-[11px] font-bold text-[#1C1A17]">Preview Visual</span>
                              </div>
                              <p className="text-[10px] text-[#57524A] leading-tight">
                                Background {theme.name.toLowerCase()} dengan aksen warna khusus.
                              </p>
                            </div>

                            {/* Select Button */}
                            <button
                              type="button"
                              className={`w-full py-2.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-all ${
                                isSelected
                                  ? 'bg-[#1C1A17] text-white shadow-md'
                                  : 'bg-[#F7F4EE] hover:bg-[#EFEAE1] text-[#1C1A17]'
                              }`}
                            >
                              {isSelected ? (
                                <>
                                  <Check className="w-3.5 h-3.5 text-[#D4B875]" />
                                  <span>Tema Terpilih</span>
                                </>
                              ) : (
                                <span>Pilih Tema Ini →</span>
                              )}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* ============================================================ */}
              {/* TAB 3: BRANDING & CONTACT SETTINGS                           */}
              {/* ============================================================ */}
              {activeTab === 'branding' && (
                <form onSubmit={handleSaveBranding} className="space-y-6">
                  <div className="flex items-center justify-between pb-4 border-b border-[#E7E1D8]">
                    <div>
                      <h4 className="font-serif font-bold text-lg text-[#1C1A17]">
                        Pengaturan Identitas &amp; Branding
                      </h4>
                      <p className="text-xs text-[#57524A]">
                        Ubah nama, kontak, dan statistik pabrik yang tampil di halaman utama.
                      </p>
                    </div>

                    {saveSuccess && (
                      <span className="text-xs font-semibold text-emerald-700 bg-emerald-100 px-3 py-1 rounded-full flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Tersimpan!</span>
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-[#8A8378] mb-1">
                        Nama Brand Layanan
                      </label>
                      <input
                        type="text"
                        value={formSettings.brand_name}
                        onChange={(e) => setFormSettings({ ...formSettings, brand_name: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-[#E7E1D8] text-sm focus:border-[#B08D4F] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-[#8A8378] mb-1">
                        Tagline Layanan
                      </label>
                      <input
                        type="text"
                        value={formSettings.brand_tagline}
                        onChange={(e) => setFormSettings({ ...formSettings, brand_tagline: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-[#E7E1D8] text-sm focus:border-[#B08D4F] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-[#8A8378] mb-1">
                        Nomor WhatsApp Resmi
                      </label>
                      <input
                        type="text"
                        value={formSettings.whatsapp}
                        onChange={(e) => setFormSettings({ ...formSettings, whatsapp: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-[#E7E1D8] text-sm focus:border-[#B08D4F] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-[#8A8378] mb-1">
                        Email Resmi
                      </label>
                      <input
                        type="email"
                        value={formSettings.email}
                        onChange={(e) => setFormSettings({ ...formSettings, email: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-[#E7E1D8] text-sm focus:border-[#B08D4F] focus:outline-none"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold uppercase tracking-wider text-[#8A8378] mb-1">
                        Alamat Kantor / Pabrik
                      </label>
                      <input
                        type="text"
                        value={formSettings.address}
                        onChange={(e) => setFormSettings({ ...formSettings, address: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-[#E7E1D8] text-sm focus:border-[#B08D4F] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-[#8A8378] mb-1">
                        Nama Pabrik Utama
                      </label>
                      <input
                        type="text"
                        value={formSettings.kingparfum_name}
                        onChange={(e) => setFormSettings({ ...formSettings, kingparfum_name: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-[#E7E1D8] text-sm focus:border-[#B08D4F] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-[#8A8378] mb-1">
                        Kapasitas Produksi Bulanan
                      </label>
                      <input
                        type="text"
                        value={formSettings.kingparfum_capacity}
                        onChange={(e) => setFormSettings({ ...formSettings, kingparfum_capacity: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-[#E7E1D8] text-sm focus:border-[#B08D4F] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="pt-4 flex justify-end">
                    <button
                      type="submit"
                      disabled={savingSettings}
                      className="px-6 py-2.5 rounded-full bg-gradient-to-r from-[#D4B875] to-[#B08D4F] text-[#1C1A17] font-semibold text-xs sm:text-sm shadow-md hover:shadow-lg transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      <Save className="w-4 h-4" />
                      <span>{savingSettings ? 'Menyimpan...' : 'Simpan Perubahan'}</span>
                    </button>
                  </div>
                </form>
              )}

              {/* ============================================================ */}
              {/* TAB 4: INBOX SAMPEL & BRIEF                                  */}
              {/* ============================================================ */}
              {activeTab === 'inbox' && (
                <div className="space-y-6">
                  <div className="flex items-center justify-between pb-4 border-b border-[#E7E1D8]">
                    <div>
                      <h4 className="font-serif font-bold text-lg text-[#1C1A17]">
                        Permintaan Sampel Masuk
                      </h4>
                      <p className="text-xs text-[#57524A]">
                        Data calon klien yang meminta tester wewangian dari website.
                      </p>
                    </div>

                    <button
                      onClick={loadInbox}
                      className="px-3 py-1.5 rounded-lg border border-[#E7E1D8] text-xs font-semibold hover:bg-[#F7F4EE] flex items-center gap-1 cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Refresh</span>
                    </button>
                  </div>

                  {loadingInbox ? (
                    <div className="text-center py-8 text-xs text-[#8A8378]">Memuat inbox...</div>
                  ) : sampleRequests.length === 0 ? (
                    <div className="p-8 rounded-2xl bg-[#F7F4EE] border border-dashed border-[#E7E1D8] text-center text-xs text-[#57524A]">
                      Belum ada permintaan sampel tersimpan di database.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {sampleRequests.map((req, idx) => (
                        <div
                          key={idx}
                          className="p-4 rounded-xl bg-white border border-[#E7E1D8] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs"
                        >
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <strong className="text-sm font-semibold text-[#1C1A17]">{req.name}</strong>
                              <span className="text-[10px] bg-[#B08D4F]/10 text-[#8C6E3A] px-2 py-0.5 rounded-md font-semibold">
                                {req.whatsapp}
                              </span>
                            </div>
                            <p className="text-[#57524A]">{req.address}</p>
                            {req.notes && <p className="text-[#8A8378] italic">"{req.notes}"</p>}
                          </div>

                          <a
                            href={`https://wa.me/${(req.whatsapp || '').replace(/\D/g, '').replace(/^0/, '62')}?text=${encodeURIComponent(
                              `Halo ${req.name}, terima kasih telah meminta sampel aroma di Scentia Ultimacos. Kami sedang memproses tester Anda.`
                            )}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-3.5 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold flex items-center gap-1 shrink-0"
                          >
                            <Phone className="w-3.5 h-3.5" />
                            <span>Hubungi WA</span>
                          </a>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Section Briefs */}
                  <div className="pt-6 border-t border-[#E7E1D8]">
                    <h4 className="font-serif font-bold text-lg text-[#1C1A17] mb-3">
                      Project Brief Masuk ({briefs.length})
                    </h4>
                    {briefs.length === 0 ? (
                      <div className="p-6 rounded-2xl bg-[#F7F4EE] border border-dashed border-[#E7E1D8] text-center text-xs text-[#57524A]">
                        Belum ada brief tersimpan di database.
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {briefs.map((b, idx) => (
                          <div key={idx} className="p-4 rounded-xl bg-white border border-[#E7E1D8] text-xs space-y-1">
                            <div className="flex items-center justify-between">
                              <strong className="text-sm font-semibold text-[#1C1A17]">{b.name}</strong>
                              <span className="text-[11px] font-semibold text-[#8C6E3A]">{b.tier} · {b.size}</span>
                            </div>
                            <p className="text-[#57524A]">
                              Brand: <strong>{b.brand_name || '-'}</strong> · Target: {b.target_market} · Karakter: {b.scent_character}
                            </p>
                            {b.notes && <p className="text-[#8A8378] italic">"{b.notes}"</p>}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* ============================================================ */}
              {/* TAB 5: DATABASE STATUS                                       */}
              {/* ============================================================ */}
              {activeTab === 'db' && (
                <div className="space-y-6">
                  <div className="flex items-center justify-between pb-4 border-b border-[#E7E1D8]">
                    <div>
                      <h4 className="font-serif font-bold text-lg text-[#1C1A17]">
                        Status Sinkronisasi Supabase
                      </h4>
                      <p className="text-xs text-[#57524A]">
                        Pemeriksaan real-time koneksi tabel data website.
                      </p>
                    </div>

                    <button
                      onClick={checkDatabase}
                      disabled={checkingDb}
                      className="px-4 py-2 rounded-xl bg-[#F7F4EE] border border-[#E7E1D8] hover:border-[#B08D4F] text-xs font-semibold text-[#1C1A17] flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${checkingDb ? 'animate-spin' : ''}`} />
                      <span>{checkingDb ? 'Memeriksa...' : 'Cek Ulang'}</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {Object.entries(dbStatus).length === 0 ? (
                      <div className="col-span-2 text-center py-8 text-xs text-[#8A8378]">
                        Klik "Cek Ulang" untuk memverifikasi tabel.
                      </div>
                    ) : (
                      Object.entries(dbStatus).map(([table, st]) => (
                        <div
                          key={table}
                          className={`p-4 rounded-xl border flex items-center justify-between text-xs font-medium ${
                            st.ok
                              ? 'bg-emerald-50/50 border-emerald-200 text-emerald-900'
                              : 'bg-red-50/50 border-red-200 text-red-900'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            {st.ok ? (
                              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                            ) : (
                              <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                            )}
                            <span className="font-mono font-semibold">{table}</span>
                          </div>
                          <span className="text-[11px] opacity-80">{st.message}</span>
                        </div>
                      ))
                    )}
                  </div>

                  <div className="p-4 rounded-2xl bg-[#F7F4EE] border border-[#E7E1D8] space-y-2 text-xs text-[#57524A]">
                    <strong className="text-[#1C1A17] block font-semibold">
                      Tips Manajemen Data:
                    </strong>
                    <p>
                      Semua gambar showcase botol dan perubahan tema disimpan secara otomatis di cache lokal dan tersinkronisasi di website Anda, sehingga website selalu berkecepatan tinggi dan dapat diubah secara instan kapan pun tanpa hambatan.
                    </p>
                  </div>
                </div>
              )}

            </div>
          </div>
        )}
      </div>
    </div>
  );
};
