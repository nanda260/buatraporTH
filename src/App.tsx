import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Check,
  Eye,
  FileDown,
  FileText,
  PenLine,
  Printer,
  Settings,
  UserPlus,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { AspectCard } from './components/AspectCard';
import { RaporPreview } from './components/RaporPreview';
import { SchoolSettingsModal } from './components/SchoolSettingsModal';
import { ASPECT_LIST, EMPTY_STUDENT_DRAFT, NARRATIVE_TEMPLATES } from './data/defaults';
import type { AspectKey, PhotoItem, SchoolSettings, StudentDraft } from './types/rapor';
import { exportRaporDocx } from './utils/docxExport';
import { exportRaporPdf } from './utils/pdfExport';
import {
  clearStudentDraft,
  loadSchoolSettings,
  loadStudentDraft,
  saveSchoolSettings,
  saveStudentDraft,
} from './utils/storage';

const A4_WIDTH_PX = 794; // 210mm at 96dpi

export function App() {
  const [settings, setSettings] = useState<SchoolSettings>(() => loadSchoolSettings());
  const [draft, setDraft] = useState<StudentDraft>(() => structuredClone(EMPTY_STUDENT_DRAFT));
  const [hydrated, setHydrated] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [showRefleksiTpl, setShowRefleksiTpl] = useState(false);
  const [mobileTab, setMobileTab] = useState<'form' | 'preview'>('form');
  const [autoFitZoom, setAutoFitZoom] = useState(true);
  const [zoom, setZoom] = useState(0.68);
  const [previewHeight, setPreviewHeight] = useState<number | null>(null);
  const [exporting, setExporting] = useState<'docx' | 'pdf' | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const previewRef = useRef<HTMLDivElement>(null);
  const previewScrollRef = useRef<HTMLDivElement>(null);
  const refleksiMenuRef = useRef<HTMLDivElement>(null);

  // Measure unscaled preview height so scaled wrapper never leaves ghost empty space
  useEffect(() => {
    const el = previewRef.current;
    if (!el) return;
    const updateHeight = () => setPreviewHeight(el.offsetHeight);
    updateHeight();
    const observer = new ResizeObserver(updateHeight);
    observer.observe(el);
    return () => observer.disconnect();
  }, [hydrated, mobileTab]);

  // Auto-fit A4 preview zoom to available container width so mobile has zero horizontal scroll leak
  useEffect(() => {
    const container = previewScrollRef.current;
    if (!container || !autoFitZoom) return;

    const computeFit = () => {
      const style = window.getComputedStyle(container);
      const padX = parseFloat(style.paddingLeft) + parseFloat(style.paddingRight);
      const avail = container.clientWidth - padX;
      if (avail <= 0) return;
      const maxZoom = window.innerWidth >= 1024 ? 0.78 : 0.96;
      const next = Math.min(maxZoom, Math.max(0.32, +(avail / A4_WIDTH_PX).toFixed(2)));
      setZoom(next);
    };

    computeFit();
    const observer = new ResizeObserver(computeFit);
    observer.observe(container);
    return () => observer.disconnect();
  }, [autoFitZoom, mobileTab]);

  useEffect(() => {
    let active = true;
    loadStudentDraft()
      .then((loaded) => {
        if (active) {
          setDraft(loaded);
          setHydrated(true);
        }
      })
      .catch(() => {
        if (active) {
          setErrorMessage('Gagal memuat draf tersimpan. Memulai dengan formulir kosong.');
          setHydrated(true);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    saveSchoolSettings(settings);
  }, [settings]);

  useEffect(() => {
    if (!hydrated) return;
    const timer = setTimeout(() => {
      void saveStudentDraft(draft);
    }, 350);
    return () => clearTimeout(timer);
  }, [draft, hydrated]);

  useEffect(() => {
    if (!showRefleksiTpl) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowRefleksiTpl(false);
    };
    const onClickOutside = (e: MouseEvent) => {
      if (refleksiMenuRef.current && !refleksiMenuRef.current.contains(e.target as Node)) {
        setShowRefleksiTpl(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onClickOutside);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onClickOutside);
    };
  }, [showRefleksiTpl]);

  const effectiveNickname =
    draft.namaPanggilan.trim() || draft.namaSiswa.trim().split(/\s+/)[0] || 'Ananda';

  const updateField = <K extends keyof StudentDraft>(key: K, value: StudentDraft[K]) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
  };

  const updateNarasi = (aspect: AspectKey, value: string) => {
    setDraft((prev) => ({
      ...prev,
      narasi: { ...prev.narasi, [aspect]: value },
    }));
  };

  const updateFotos = (aspect: AspectKey, value: PhotoItem[]) => {
    setDraft((prev) => ({
      ...prev,
      fotos: { ...prev.fotos, [aspect]: value },
    }));
  };

  const sectionStatus = [
    {
      id: 'sec-identitas',
      label: 'Identitas',
      done: draft.namaSiswa.trim().length > 0,
    },
    ...ASPECT_LIST.map((aspect) => ({
      id: `sec-${aspect.key}`,
      label: aspect.shortTitle,
      done: draft.narasi[aspect.key].trim().length > 0,
    })),
    {
      id: 'sec-refleksi',
      label: 'Refleksi',
      done: draft.refleksiGuru.trim().length > 0,
    },
  ];
  const completedCount = sectionStatus.filter((s) => s.done).length;

  const handleNextStudent = async () => {
    const hasContent =
      draft.namaSiswa.trim() !== '' ||
      Object.values(draft.narasi).some((n) => n.trim() !== '') ||
      Object.values(draft.fotos).some((f) => f.length > 0);

    if (
      hasContent &&
      !window.confirm(
        'Kosongkan data dan foto siswa saat ini untuk mulai mengisi siswa berikutnya?\n\nPengaturan sekolah, kelas, guru, dan tanggal rapor tetap tersimpan.'
      )
    ) {
      return;
    }

    setErrorMessage(null);
    await clearStudentDraft();
    setDraft(structuredClone(EMPTY_STUDENT_DRAFT));
    flashStatus('Formulir siap untuk siswa berikutnya.');
  };

  const handleExportDocx = async () => {
    setErrorMessage(null);
    setExporting('docx');
    try {
      await exportRaporDocx(settings, draft);
      flashStatus('File DOCX berhasil diunduh.');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Gagal membuat file DOCX.');
    } finally {
      setExporting(null);
    }
  };

  const handleExportPdf = async () => {
    if (!previewRef.current) return;
    setErrorMessage(null);
    setExporting('pdf');
    try {
      await exportRaporPdf(previewRef.current, settings, draft);
      flashStatus('File PDF berhasil diunduh.');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Gagal membuat file PDF.');
    } finally {
      setExporting(null);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const jumpToPreviewPage = (pageNum: number) => {
    const el = document.getElementById(`preview-page-${pageNum}`);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const adjustZoom = (delta: number) => {
    setAutoFitZoom(false);
    setZoom((z) => Math.min(1, Math.max(0.32, +(z + delta).toFixed(2))));
  };

  const flashStatus = (msg: string) => {
    setStatusMessage(msg);
    setTimeout(() => setStatusMessage(null), 4000);
  };

  return (
    <div className="min-h-dvh lg:h-dvh lg:overflow-hidden flex flex-col bg-[#F4F7FB] text-[#132238] print-only-container">
      {/* Compact Header: Mobile shows identity + 2 utility actions; Tablet/Desktop adds export actions */}
      <header className="sticky top-0 z-30 shrink-0 editorial-rule bg-white no-print">
        <div className="h-1 w-full bg-[#002060]" />
        <div className="mx-auto flex max-w-[1640px] items-center justify-between gap-2 px-3 py-2 sm:px-6 sm:py-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src="/template/assets/logo.png"
              alt="Logo TK Tunas Harapan Giling"
              className="h-9 w-9 sm:h-10 sm:w-10 shrink-0 rounded-md border border-[#CBD7EA] bg-white p-0.5 object-contain"
            />
            <div className="min-w-0">
              <h1 className="truncate text-sm sm:text-base lg:text-lg font-extrabold leading-tight text-[#002060]">
                {settings.namaSekolah}
              </h1>
              <p className="mt-0.5 truncate text-[11px] sm:text-xs text-[#475569]">
                {settings.kelas} &middot; Sem {settings.semesterTA}
                <span className="hidden sm:inline">
                  {' '}
                  &middot;{' '}
                  <span className="font-semibold text-[#235D43]">
                    {statusMessage || 'Tersimpan otomatis'}
                  </span>
                </span>
              </p>
            </div>
          </div>

          {/* Utility + Export Actions */}
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="inline-flex h-11 sm:h-auto sm:min-h-[44px] items-center justify-center gap-1.5 rounded-md border border-[#CBD7EA] bg-white px-2.5 sm:px-3 text-xs font-semibold text-[#132238] hover:border-[#1F56B3] hover:bg-[#F0F5FC] active:bg-[#DCE8F8] transition-colors"
              aria-label="Pengaturan Sekolah"
            >
              <Settings className="h-4 w-4 text-[#1F56B3]" />
              <span className="hidden md:inline">Pengaturan</span>
            </button>

            <button
              type="button"
              onClick={handleNextStudent}
              className="inline-flex h-11 sm:h-auto sm:min-h-[44px] items-center justify-center gap-1.5 rounded-md border border-[#CBD7EA] bg-white px-2.5 sm:px-3 text-xs font-semibold text-[#132238] hover:border-[#1F56B3] hover:bg-[#F0F5FC] active:bg-[#DCE8F8] transition-colors"
              aria-label="Siswa Berikutnya"
            >
              <UserPlus className="h-4 w-4 text-[#1F56B3]" />
              <span className="hidden md:inline">Siswa Berikutnya</span>
            </button>

            {/* Export buttons in top bar on Tablet/Desktop (md+); on Phone they live in the thumb-friendly bottom bar */}
            <div className="hidden md:flex items-center gap-2">
              <div className="mx-0.5 h-6 w-px bg-[#CBD7EA]" />

              <button
                type="button"
                disabled={exporting !== null}
                onClick={handleExportDocx}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md bg-[#002060] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#001747] active:bg-[#001033] transition-colors disabled:opacity-60"
              >
                <FileText className="h-4 w-4" />
                {exporting === 'docx' ? 'Menyusun...' : 'Unduh DOCX'}
              </button>

              <button
                type="button"
                disabled={exporting !== null}
                onClick={handleExportPdf}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md bg-[#235D43] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#1B4A35] active:bg-[#143928] transition-colors disabled:opacity-60"
              >
                <FileDown className="h-4 w-4" />
                {exporting === 'pdf' ? 'Menyusun...' : 'Unduh PDF'}
              </button>

              <button
                type="button"
                onClick={handlePrint}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md border border-[#CBD7EA] bg-white px-3 py-2 text-xs font-semibold text-[#132238] hover:border-[#1F56B3] hover:bg-[#F0F5FC] transition-colors"
                title="Cetak langsung ke printer atau simpan sebagai PDF vektor"
              >
                <Printer className="h-4 w-4 text-[#475569]" />
                <span className="hidden xl:inline">Cetak</span>
              </button>
            </div>
          </div>
        </div>

        {/* Tablet-only (md..lg) Form / Preview switcher; Phone uses Bottom Nav Bar */}
        <div className="hidden md:flex lg:hidden border-t border-[#DCE5F4]">
          <button
            type="button"
            onClick={() => setMobileTab('form')}
            className={`flex-1 inline-flex min-h-[44px] items-center justify-center gap-2 text-xs font-bold border-b-2 transition-colors ${
              mobileTab === 'form'
                ? 'border-[#1F56B3] text-[#002060] bg-[#F4F7FB]'
                : 'border-transparent text-[#475569]'
            }`}
          >
            <PenLine className="h-4 w-4" />
            Isi Rapor ({completedCount}/6)
          </button>
          <button
            type="button"
            onClick={() => setMobileTab('preview')}
            className={`flex-1 inline-flex min-h-[44px] items-center justify-center gap-2 text-xs font-bold border-b-2 transition-colors ${
              mobileTab === 'preview'
                ? 'border-[#1F56B3] text-[#002060] bg-[#F4F7FB]'
                : 'border-transparent text-[#475569]'
            }`}
          >
            <Eye className="h-4 w-4" />
            Pratinjau A4
          </button>
        </div>
      </header>

      {/* Mobile toast feedback banner when status changes on phone */}
      {statusMessage && (
        <div
          role="status"
          className="sm:hidden border-b border-[#235D43]/25 bg-[#EAF4EE] px-4 py-2 text-xs font-semibold text-[#1B4A35] no-print"
        >
          {statusMessage}
        </div>
      )}

      {/* Inline Error Banner (R-27) */}
      {errorMessage && (
        <div
          role="alert"
          className="border-b border-[#B91C1C]/30 bg-[#FEF2F2] px-4 py-2.5 text-xs text-[#991B1B] no-print"
        >
          <div className="mx-auto flex max-w-[1640px] items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
            <button
              type="button"
              onClick={() => setErrorMessage(null)}
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded hover:bg-[#B91C1C]/10"
              aria-label="Tutup pesan galat"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Main Workspace: Mobile single-column + bottom bar padding, Tablet centered max-w-3xl, Desktop split-pane */}
      <main className="mx-auto flex w-full max-w-[1640px] flex-1 min-h-0 flex-col lg:flex-row pb-24 md:pb-0 print-only-container">
        {/* LEFT: Teacher Form Desk */}
        <div
          className={`w-full lg:w-[46%] lg:h-full lg:overflow-y-auto lg:border-r lg:border-[#CBD7EA] no-print ${
            mobileTab === 'preview' ? 'hidden lg:block' : 'block'
          }`}
        >
          {/* Section Navigator: horizontal swipe rail on phone, wrapped bar on tablet/desktop */}
          <nav
            aria-label="Navigasi bagian rapor"
            className="sticky top-[61px] md:top-[109px] lg:top-0 z-20 border-b border-[#CBD7EA] bg-[#EAF0FA] px-3 py-2 sm:px-6"
          >
            <div className="mx-auto md:max-w-3xl lg:max-w-none flex items-center justify-between gap-2">
              <div className="no-scrollbar flex flex-nowrap lg:flex-wrap items-center gap-2 overflow-x-auto py-0.5">
                {sectionStatus.map((sec) => (
                  <a
                    key={sec.id}
                    href={`#${sec.id}`}
                    className={`inline-flex min-h-[44px] lg:min-h-[36px] shrink-0 items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors ${
                      sec.done
                        ? 'border-[#235D43]/40 bg-[#EAF4EE] text-[#1B4A35] hover:border-[#235D43] active:bg-[#D8ECDF]'
                        : 'border-[#B4C6E7] bg-white text-[#334155] hover:border-[#1F56B3] hover:text-[#002060] active:bg-[#DCE8F8]'
                    }`}
                  >
                    {sec.done && <Check className="h-3.5 w-3.5 text-[#235D43]" />}
                    <span>{sec.label}</span>
                  </a>
                ))}
              </div>
              <span className="hidden sm:inline shrink-0 text-xs font-semibold tabular-nums text-[#002060]">
                {completedCount}/6
              </span>
            </div>
          </nav>

          {!hydrated ? (
            <div className="p-8 text-center text-sm text-[#475569]">
              Memuat draf terakhir dari penyimpanan browser...
            </div>
          ) : (
            <div className="mx-auto md:max-w-3xl lg:max-w-none space-y-6 sm:space-y-8 p-3.5 sm:p-6">
              {/* BAGIAN 01: Identitas Siswa */}
              <section id="sec-identitas" className="scroll-mt-32 lg:scroll-mt-20">
                <div className="mb-3.5 flex flex-wrap items-baseline justify-between gap-2 editorial-rule pb-2">
                  <div className="flex items-baseline gap-2">
                    <span className="text-xs font-extrabold tabular-nums text-[#1F56B3]">01</span>
                    <h2 className="text-base sm:text-lg font-extrabold text-[#002060]">
                      Identitas Siswa
                    </h2>
                  </div>
                  <span className="text-xs text-[#475569]">
                    Guru: <strong className="font-semibold text-[#132238]">{settings.guruKelas}</strong>
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  <label className="block sm:col-span-2">
                    <span className="mb-1 block text-xs font-semibold text-[#334155]">
                      Nama Lengkap Siswa
                    </span>
                    <input
                      type="text"
                      value={draft.namaSiswa}
                      onChange={(e) => updateField('namaSiswa', e.target.value)}
                      placeholder="Masukkan nama lengkap siswa"
                      className="w-full min-h-[44px] rounded-md border border-[#CBD7EA] bg-white px-3.5 py-2 text-sm text-[#132238] placeholder:text-[#64748B] focus:border-[#1F56B3]"
                    />
                  </label>

                  <label className="block sm:col-span-2">
                    <span className="mb-1 flex items-center justify-between text-xs font-semibold text-[#334155]">
                      <span>Nama Panggilan (untuk Contoh Narasi)</span>
                      <span className="text-[11px] font-medium text-[#475569]">Opsional</span>
                    </span>
                    <input
                      type="text"
                      value={draft.namaPanggilan}
                      onChange={(e) => updateField('namaPanggilan', e.target.value)}
                      placeholder="Masukkan nama panggilan anak"
                      className="w-full min-h-[44px] rounded-md border border-[#CBD7EA] bg-white px-3.5 py-2 text-sm text-[#132238] placeholder:text-[#64748B] focus:border-[#1F56B3]"
                    />
                  </label>

                  <label className="block">
                    <span className="mb-1 block text-xs font-semibold text-[#334155]">
                      Tinggi Badan (Cm)
                    </span>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={draft.tinggiBadan}
                      onChange={(e) => updateField('tinggiBadan', e.target.value)}
                      placeholder="Misal: 103"
                      className="w-full min-h-[44px] rounded-md border border-[#CBD7EA] bg-white px-3.5 py-2 text-sm tabular-nums text-[#132238] placeholder:text-[#64748B] focus:border-[#1F56B3]"
                    />
                  </label>

                  <label className="block">
                    <span className="mb-1 block text-xs font-semibold text-[#334155]">
                      Berat Badan (Kg)
                    </span>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={draft.beratBadan}
                      onChange={(e) => updateField('beratBadan', e.target.value)}
                      placeholder="Misal: 16"
                      className="w-full min-h-[44px] rounded-md border border-[#CBD7EA] bg-white px-3.5 py-2 text-sm tabular-nums text-[#132238] placeholder:text-[#64748B] focus:border-[#1F56B3]"
                    />
                  </label>
                </div>
              </section>

              {/* BAGIAN 02: 4 Aspek Perkembangan */}
              <section className="rounded-lg border border-[#CBD7EA] bg-white p-4 sm:p-6">
                <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2 editorial-rule pb-2">
                  <div className="flex items-baseline gap-2">
                    <span className="text-xs font-extrabold tabular-nums text-[#1F56B3]">02</span>
                    <h2 className="text-base sm:text-lg font-extrabold text-[#002060]">
                      Capaian Perkembangan dan Foto
                    </h2>
                  </div>
                  <span className="text-xs font-medium text-[#475569]">
                    4 aspek Kurikulum Merdeka
                  </span>
                </div>

                <div className="space-y-6">
                  {ASPECT_LIST.map((aspect, idx) => (
                    <AspectCard
                      key={aspect.key}
                      id={`sec-${aspect.key}`}
                      chapterCode={`02.${idx + 1}`}
                      aspect={aspect}
                      narasi={draft.narasi[aspect.key]}
                      fotos={draft.fotos[aspect.key]}
                      namaPanggilan={effectiveNickname}
                      onNarasiChange={(val) => updateNarasi(aspect.key, val)}
                      onFotosChange={(next) => updateFotos(aspect.key, next)}
                    />
                  ))}
                </div>
              </section>

              {/* BAGIAN 03: Refleksi Guru dan Rekap Kehadiran */}
              <section id="sec-refleksi" className="scroll-mt-32 lg:scroll-mt-20 space-y-4 sm:space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2.5 editorial-rule pb-2">
                  <div className="flex items-baseline gap-2">
                    <span className="text-xs font-extrabold tabular-nums text-[#1F56B3]">03</span>
                    <h2 className="text-base sm:text-lg font-extrabold text-[#002060]">
                      Refleksi Guru dan Kehadiran
                    </h2>
                  </div>

                  <div ref={refleksiMenuRef} className="relative">
                    <button
                      type="button"
                      aria-expanded={showRefleksiTpl}
                      onClick={() => setShowRefleksiTpl((v) => !v)}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md border border-[#B4C6E7] bg-white px-3 py-2 text-xs font-semibold text-[#002060] hover:border-[#1F56B3] hover:bg-[#EAF0FA] active:bg-[#DCE8F8] transition-colors"
                    >
                      <BookOpen className="h-4 w-4" />
                      Contoh Refleksi
                    </button>
                    {showRefleksiTpl && (
                      <>
                        <div
                          className="fixed inset-0 z-30 bg-[#0B1936]/30 sm:hidden"
                          onClick={() => setShowRefleksiTpl(false)}
                          aria-hidden="true"
                        />
                        <div className="fixed inset-x-3 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] max-h-[65dvh] overflow-y-auto z-40 sm:absolute sm:inset-x-auto sm:bottom-auto sm:right-0 sm:mt-1.5 sm:w-80 sm:max-h-[70vh] rounded-lg border border-[#B4C6E7] bg-white p-2 shadow-xl">
                          <p className="border-b border-[#E4ECF7] px-2.5 py-1.5 text-xs text-[#475569]">
                            Pilih contoh refleksi untuk{' '}
                            <strong className="font-semibold text-[#002060]">
                              {effectiveNickname}
                            </strong>
                            :
                          </p>
                          <div className="mt-1 space-y-1">
                            {NARRATIVE_TEMPLATES.refleksiGuru.map((tpl) => (
                              <button
                                key={tpl.label}
                                type="button"
                                onClick={() => {
                                  updateField(
                                    'refleksiGuru',
                                    tpl.text.replace(/\{nama\}/g, effectiveNickname)
                                  );
                                  setShowRefleksiTpl(false);
                                }}
                                className="w-full min-h-[44px] rounded-md px-2.5 py-2 text-left text-xs hover:bg-[#F0F5FC] active:bg-[#DCE8F8] transition-colors"
                              >
                                <div className="font-bold text-[#002060]">{tpl.label}</div>
                                <div className="mt-0.5 line-clamp-2 text-[11px] leading-relaxed text-[#475569]">
                                  {tpl.text.replace(/\{nama\}/g, effectiveNickname)}
                                </div>
                              </button>
                            ))}
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#334155]">
                    Catatan Refleksi Guru untuk Orang Tua
                  </label>
                  <textarea
                    rows={4}
                    value={draft.refleksiGuru}
                    onChange={(e) => updateField('refleksiGuru', e.target.value)}
                    placeholder='Tuliskan refleksi guru, atau pilih dari tombol "Contoh Refleksi".'
                    className="w-full rounded-md border border-[#CBD7EA] bg-white px-3.5 py-2.5 text-sm leading-relaxed text-[#132238] placeholder:text-[#64748B] focus:border-[#1F56B3]"
                  />
                </div>

                {/* Attendance Book Ledger (collapses cleanly on extra-narrow screens) */}
                <div>
                  <span className="mb-2 block text-xs font-semibold text-[#334155]">
                    Rekap Ketidakhadiran (isi angka hari atau tanda &ldquo;-&rdquo;)
                  </span>
                  <div className="grid grid-cols-1 min-[360px]:grid-cols-3 divide-y min-[360px]:divide-y-0 min-[360px]:divide-x divide-[#CBD7EA] overflow-hidden rounded-md border border-[#CBD7EA] bg-white">
                    <div>
                      <label
                        htmlFor="input-sakit"
                        className="block border-b border-[#CBD7EA] px-2 py-2 text-center text-xs font-bold text-[#132238]"
                        style={{ backgroundColor: '#FF99FF' }}
                      >
                        Sakit
                      </label>
                      <input
                        id="input-sakit"
                        type="text"
                        value={draft.sakit}
                        onChange={(e) => updateField('sakit', e.target.value)}
                        className="w-full min-h-[44px] bg-white px-2 py-2 text-center text-sm font-semibold tabular-nums text-[#132238]"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="input-izin"
                        className="block border-b border-[#CBD7EA] px-2 py-2 text-center text-xs font-bold text-[#132238]"
                        style={{ backgroundColor: '#BDD6EE' }}
                      >
                        Izin
                      </label>
                      <input
                        id="input-izin"
                        type="text"
                        value={draft.izin}
                        onChange={(e) => updateField('izin', e.target.value)}
                        className="w-full min-h-[44px] bg-white px-2 py-2 text-center text-sm font-semibold tabular-nums text-[#132238]"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="input-alpa"
                        className="block border-b border-[#CBD7EA] px-2 py-2 text-center text-xs font-bold text-[#132238]"
                        style={{ backgroundColor: '#FFD966' }}
                      >
                        Tanpa Ket.
                      </label>
                      <input
                        id="input-alpa"
                        type="text"
                        value={draft.tanpaKeterangan}
                        onChange={(e) => updateField('tanpaKeterangan', e.target.value)}
                        className="w-full min-h-[44px] bg-white px-2 py-2 text-center text-sm font-semibold tabular-nums text-[#132238]"
                      />
                    </div>
                  </div>
                </div>
              </section>
            </div>
          )}
        </div>

        {/* RIGHT: A4 Print Desk Preview (Auto-fits width on phone & tablet) */}
        <div
          className={`w-full lg:w-[54%] lg:h-full bg-[#E4ECF7] print-only-container ${
            mobileTab === 'form' ? 'hidden lg:flex lg:flex-col' : 'flex flex-col'
          }`}
        >
          {/* Preview Toolbar with >=44px touch targets */}
          <div className="shrink-0 z-20 flex flex-wrap items-center justify-between gap-2 border-b border-[#CBD7EA] bg-[#EDF3FC] px-3 py-2 sm:px-4 text-xs text-[#334155] no-print">
            <div className="flex items-center gap-1.5">
              <span className="hidden sm:inline font-bold text-[#002060] mr-1">Halaman:</span>
              {[1, 2, 3].map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => jumpToPreviewPage(p)}
                  className="min-h-[44px] min-w-[44px] rounded-md border border-[#B4C6E7] bg-white px-2.5 text-xs font-semibold text-[#002060] hover:border-[#1F56B3] hover:bg-[#F4F7FB] active:bg-[#DCE8F8] transition-colors"
                >
                  Hal {p}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => adjustZoom(-0.1)}
                className="inline-flex h-11 w-11 items-center justify-center rounded-md border border-[#B4C6E7] bg-white text-[#002060] hover:border-[#1F56B3] active:bg-[#DCE8F8]"
                aria-label="Perkecil pratinjau"
              >
                <ZoomOut className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setAutoFitZoom(true)}
                className={`min-h-[44px] rounded-md border px-2.5 text-xs font-semibold tabular-nums transition-colors ${
                  autoFitZoom
                    ? 'border-[#1F56B3] bg-[#EAF0FA] text-[#002060]'
                    : 'border-[#B4C6E7] bg-white text-[#002060]'
                }`}
                title="Sesuaikan otomatis ke lebar layar"
              >
                {Math.round(zoom * 100)}%
              </button>
              <button
                type="button"
                onClick={() => adjustZoom(0.1)}
                className="inline-flex h-11 w-11 items-center justify-center rounded-md border border-[#B4C6E7] bg-white text-[#002060] hover:border-[#1F56B3] active:bg-[#DCE8F8]"
                aria-label="Perbesar pratinjau"
              >
                <ZoomIn className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div
            ref={previewScrollRef}
            className="flex-1 min-h-0 overflow-auto p-3 sm:p-6 print-only-container"
          >
            <div
              className="rapor-preview-outer mx-auto"
              style={{
                width: `calc(210mm * ${zoom})`,
                height: previewHeight ? `${Math.ceil(previewHeight * zoom)}px` : undefined,
              }}
            >
              <div
                className="rapor-preview-scaler"
                style={{
                  width: '210mm',
                  transform: `scale(${zoom})`,
                  transformOrigin: 'top left',
                }}
              >
                <RaporPreview ref={previewRef} settings={settings} draft={draft} />
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Phone-Only Bottom Action & Navigation Bar (md:hidden) with Safe Area Support */}
      <nav
        aria-label="Menu utama ponsel"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-[#CBD7EA] bg-white px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-[0_-4px_16px_rgba(0,32,96,0.08)] md:hidden no-print"
      >
        <div className="grid grid-cols-4 gap-1.5">
          <button
            type="button"
            onClick={() => setMobileTab('form')}
            className={`flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-md text-[11px] font-bold transition-colors ${
              mobileTab === 'form'
                ? 'bg-[#EAF0FA] text-[#002060]'
                : 'text-[#475569] active:bg-[#F0F5FC]'
            }`}
          >
            <PenLine className="h-4 w-4" />
            <span>Isi ({completedCount}/6)</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileTab('preview')}
            className={`flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-md text-[11px] font-bold transition-colors ${
              mobileTab === 'preview'
                ? 'bg-[#EAF0FA] text-[#002060]'
                : 'text-[#475569] active:bg-[#F0F5FC]'
            }`}
          >
            <Eye className="h-4 w-4" />
            <span>Pratinjau</span>
          </button>

          <button
            type="button"
            disabled={exporting !== null}
            onClick={handleExportDocx}
            className="flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-md bg-[#002060] text-[11px] font-bold text-white active:bg-[#001747] disabled:opacity-60"
          >
            <FileText className="h-4 w-4" />
            <span>{exporting === 'docx' ? 'Proses...' : 'DOCX'}</span>
          </button>

          <button
            type="button"
            disabled={exporting !== null}
            onClick={handleExportPdf}
            className="flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-md bg-[#235D43] text-[11px] font-bold text-white active:bg-[#1B4A35] disabled:opacity-60"
          >
            <FileDown className="h-4 w-4" />
            <span>{exporting === 'pdf' ? 'Proses...' : 'PDF'}</span>
          </button>
        </div>
      </nav>

      <SchoolSettingsModal
        open={settingsOpen}
        settings={settings}
        onChange={setSettings}
        onClose={() => setSettingsOpen(false)}
      />
    </div>
  );
}

export default App;
