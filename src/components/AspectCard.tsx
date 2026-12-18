import { useEffect, useRef, useState } from 'react';
import { BookOpen, ChevronLeft, ChevronRight, ImagePlus, Trash2 } from 'lucide-react';
import { NARRATIVE_TEMPLATES } from '../data/defaults';
import type { AspectMeta, PhotoItem } from '../types/rapor';
import { processStudentPhoto } from '../utils/imageProcessor';

interface Props {
  id: string;
  chapterCode: string;
  aspect: AspectMeta;
  narasi: string;
  fotos: PhotoItem[];
  namaPanggilan: string;
  onNarasiChange: (val: string) => void;
  onFotosChange: (next: PhotoItem[]) => void;
}

export function AspectCard({
  id,
  chapterCode,
  aspect,
  narasi,
  fotos,
  namaPanggilan,
  onNarasiChange,
  onFotosChange,
}: Props) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [showTemplates, setShowTemplates] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);

  const templates = NARRATIVE_TEMPLATES[aspect.key];

  useEffect(() => {
    if (!showTemplates) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowTemplates(false);
    };
    const onClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setShowTemplates(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onClickOutside);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onClickOutside);
    };
  }, [showTemplates]);

  const applyTemplate = (rawText: string) => {
    const childName = namaPanggilan.trim() || 'Ananda';
    const filled = rawText.replace(/\{nama\}/g, childName);
    onNarasiChange(filled);
    setShowTemplates(false);
  };

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const remaining = 4 - fotos.length;
    if (remaining <= 0) return;

    setPhotoError(null);
    setProcessing(true);
    try {
      const selected = Array.from(files).slice(0, remaining);
      const processed: PhotoItem[] = [];
      for (const file of selected) {
        if (!file.type.startsWith('image/')) {
          setPhotoError('Hanya file gambar (JPG, PNG, WebP) yang dapat diunggah.');
          continue;
        }
        processed.push(await processStudentPhoto(file));
      }
      if (processed.length > 0) {
        onFotosChange([...fotos, ...processed]);
      }
    } catch {
      setPhotoError('Sebagian foto gagal diproses. Coba pilih ulang file gambar lain.');
    } finally {
      setProcessing(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const removePhoto = (photoId: string) => {
    onFotosChange(fotos.filter((f) => f.id !== photoId));
  };

  const movePhoto = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= fotos.length) return;
    const next = [...fotos];
    [next[index], next[target]] = [next[target], next[index]];
    onFotosChange(next);
  };

  const isFilled = narasi.trim().length > 0;

  return (
    <section
      id={id}
      className="scroll-mt-32 lg:scroll-mt-20 border-t border-[#DCE5F4] pt-5 first:border-t-0 first:pt-0"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <span className="text-xs font-extrabold tabular-nums text-[#1F56B3] shrink-0">
            {chapterCode}
          </span>
          {aspect.iconPath ? (
            <img
              src={aspect.iconPath}
              alt=""
              className="h-7 w-7 shrink-0 rounded border border-[#DCE5F4] bg-[#F4F7FB] object-contain p-0.5"
            />
          ) : (
            <span
              className="inline-block h-4 w-4 shrink-0 rounded-sm border border-[#002060]/30"
              style={{ backgroundColor: aspect.headerBg }}
              title="Warna header pada cetak rapor"
            />
          )}
          <div className="min-w-0">
            <h3 className="text-sm sm:text-base font-bold leading-snug text-[#132238] break-words">
              {aspect.title}
            </h3>
          </div>
          {isFilled && (
            <span className="shrink-0 text-xs font-semibold text-[#235D43]">Terisi</span>
          )}
        </div>

        <div ref={menuRef} className="relative shrink-0">
          <button
            type="button"
            aria-expanded={showTemplates}
            onClick={() => setShowTemplates((v) => !v)}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md border border-[#B4C6E7] bg-[#F4F7FB] px-3 py-2 text-xs font-semibold text-[#002060] hover:border-[#1F56B3] hover:bg-[#EAF0FA] active:bg-[#DCE8F8] transition-colors"
          >
            <BookOpen className="h-4 w-4" />
            Contoh Narasi
          </button>

          {showTemplates && (
            <>
              <div
                className="fixed inset-0 z-30 bg-[#0B1936]/30 sm:hidden"
                onClick={() => setShowTemplates(false)}
                aria-hidden="true"
              />
              <div className="fixed inset-x-3 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] max-h-[65dvh] overflow-y-auto z-40 sm:absolute sm:inset-x-auto sm:bottom-auto sm:right-0 sm:mt-1.5 sm:w-80 sm:max-h-[70vh] rounded-lg border border-[#B4C6E7] bg-white p-2 text-[#132238] shadow-xl">
                <p className="border-b border-[#E4ECF7] px-2.5 py-1.5 text-xs text-[#475569]">
                  Otomatis mengisi nama{' '}
                  <strong className="font-semibold text-[#002060]">
                    {namaPanggilan.trim() || 'Ananda'}
                  </strong>
                  :
                </p>
                <div className="mt-1 space-y-1">
                  {templates.map((tpl) => (
                    <button
                      key={tpl.label}
                      type="button"
                      onClick={() => applyTemplate(tpl.text)}
                      className="w-full min-h-[44px] rounded-md px-2.5 py-2 text-left text-xs hover:bg-[#F0F5FC] active:bg-[#DCE8F8] transition-colors"
                    >
                      <div className="font-bold text-[#002060]">{tpl.label}</div>
                      <div className="mt-0.5 line-clamp-2 text-[11px] leading-relaxed text-[#475569]">
                        {tpl.text.replace(/\{nama\}/g, namaPanggilan.trim() || 'Ananda')}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      <div className="space-y-4">
        <div>
          <label className="mb-1.5 flex items-center justify-between text-xs font-semibold text-[#475569]">
            <span>Narasi capaian anak</span>
            <span className="tabular-nums text-[11px] font-medium">{narasi.length} karakter</span>
          </label>
          <textarea
            rows={5}
            value={narasi}
            onChange={(e) => onNarasiChange(e.target.value)}
            placeholder={`Tuliskan perkembangan ${aspect.shortTitle.toLowerCase()} anak di sini, atau pilih dari tombol "Contoh Narasi".`}
            className="w-full rounded-md border border-[#CBD7EA] bg-[#FAFCFF] px-3.5 py-2.5 text-sm leading-relaxed text-[#132238] placeholder:text-[#64748B] focus:border-[#1F56B3] focus:bg-white"
          />
        </div>

        <div>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-[#334155]">
              Foto dokumentasi ({fotos.length} dari 4)
            </span>
            <span className="text-[11px] text-[#475569]">
              Proporsi asli terjaga dan dikompresi otomatis
            </span>
          </div>

          {photoError && (
            <p
              role="alert"
              className="mb-2 rounded-md border border-[#B91C1C]/30 bg-[#FEF2F2] px-3 py-2 text-xs text-[#991B1B]"
            >
              {photoError}
            </p>
          )}

          <div className="grid grid-cols-1 min-[420px]:grid-cols-2 sm:grid-cols-4 gap-3">
            {fotos.map((photo, idx) => (
              <div
                key={photo.id}
                className="group relative aspect-[4/3] overflow-hidden rounded-md border border-[#CBD7EA] bg-[#EAF0FA]"
              >
                <img
                  src={photo.dataUrl}
                  alt={`Foto ${aspect.shortTitle} ${idx + 1}`}
                  className="h-full w-full object-contain"
                />
                <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-1 bg-[#002060]/85 p-1.5 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-within:opacity-100 transition-opacity">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => movePhoto(idx, -1)}
                      disabled={idx === 0}
                      className="inline-flex h-11 w-11 sm:h-8 sm:w-8 items-center justify-center rounded bg-white text-[#132238] active:bg-[#E4ECF7] disabled:opacity-40"
                      aria-label={`Geser foto ${idx + 1} ke kiri`}
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => movePhoto(idx, 1)}
                      disabled={idx === fotos.length - 1}
                      className="inline-flex h-11 w-11 sm:h-8 sm:w-8 items-center justify-center rounded bg-white text-[#132238] active:bg-[#E4ECF7] disabled:opacity-40"
                      aria-label={`Geser foto ${idx + 1} ke kanan`}
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => removePhoto(photo.id)}
                    className="inline-flex h-11 w-11 sm:h-8 sm:w-8 items-center justify-center rounded bg-[#B91C1C] text-white hover:bg-[#991B1B] active:bg-[#7F1D1D]"
                    aria-label={`Hapus foto ${idx + 1}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}

            {fotos.length < 4 && (
              <button
                type="button"
                disabled={processing}
                onClick={() => fileInputRef.current?.click()}
                className="flex aspect-[4/3] min-h-[96px] flex-col items-center justify-center gap-1.5 rounded-md border border-dashed border-[#9DB6DF] bg-[#F4F7FB] px-2 text-[#334155] hover:border-[#1F56B3] hover:bg-[#EAF0FA] active:bg-[#DCE8F8] hover:text-[#002060] transition-colors disabled:opacity-50"
              >
                <ImagePlus className="h-5 w-5" />
                <span className="text-xs font-semibold">
                  {processing ? 'Memproses...' : 'Unggah Foto'}
                </span>
              </button>
            )}
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={(e) => handleFiles(e.target.files)}
          />
        </div>
      </div>
    </section>
  );
}
