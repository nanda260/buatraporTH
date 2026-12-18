import { useEffect } from 'react';
import { RotateCcw, X } from 'lucide-react';
import { DEFAULT_SCHOOL_SETTINGS } from '../data/defaults';
import type { SchoolSettings } from '../types/rapor';

interface Props {
  open: boolean;
  settings: SchoolSettings;
  onChange: (next: SchoolSettings) => void;
  onClose: () => void;
}

export function SchoolSettingsModal({ open, settings, onChange, onClose }: Props) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const update = (field: keyof SchoolSettings, value: string) => {
    onChange({ ...settings, [field]: value });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#0B1936]/45 p-0 sm:p-4 backdrop-blur-[2px] no-print"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[92dvh] sm:max-h-[90dvh] overflow-y-auto rounded-t-xl sm:rounded-lg border border-[#B4C6E7] bg-white shadow-2xl pb-[env(safe-area-inset-bottom)] sm:pb-0"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-start justify-between gap-4 editorial-rule bg-[#F4F7FB] px-6 py-4">
          <div>
            <h2 id="settings-modal-title" className="text-lg font-bold text-[#002060]">
              Pengaturan Sekolah dan Rapor
            </h2>
            <p className="mt-0.5 text-xs text-[#475569]">
              Tersimpan otomatis di browser. Tidak terhapus saat menekan &ldquo;Siswa Berikutnya&rdquo;.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-[#475569] hover:bg-[#E4ECF7] hover:text-[#002060]"
            aria-label="Tutup pengaturan"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-6 p-6">
          <section className="space-y-3">
            <h3 className="text-sm font-bold text-[#002060]">Kop Surat Sekolah</h3>
            <div className="grid grid-cols-1 gap-3">
              <Field
                label="Baris 1 (Pemerintah Daerah)"
                value={settings.kopLine1}
                onChange={(v) => update('kopLine1', v)}
              />
              <Field
                label="Baris 2 (Dinas Pendidikan)"
                value={settings.kopLine2}
                onChange={(v) => update('kopLine2', v)}
              />
              <Field
                label="Baris 3 (Nama Lembaga di Kop)"
                value={settings.kopLine3}
                onChange={(v) => update('kopLine3', v)}
              />
              <Field
                label="Alamat"
                value={settings.kopAddress}
                onChange={(v) => update('kopAddress', v)}
              />
              <Field
                label="Email atau Kontak"
                value={settings.kopEmail}
                onChange={(v) => update('kopEmail', v)}
              />
            </div>
          </section>

          <section className="space-y-3 border-t border-[#DCE5F4] pt-5">
            <h3 className="text-sm font-bold text-[#002060]">Informasi Kelas dan Semester</h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field
                label="Nama Sekolah (di Tabel Identitas)"
                value={settings.namaSekolah}
                onChange={(v) => update('namaSekolah', v)}
              />
              <Field
                label="Kelas"
                value={settings.kelas}
                onChange={(v) => update('kelas', v)}
                placeholder="TK A / TK B"
              />
              <Field
                label="Fase"
                value={settings.fase}
                onChange={(v) => update('fase', v)}
                placeholder="Fondasi"
              />
              <Field
                label="Semester / Tahun Ajaran"
                value={settings.semesterTA}
                onChange={(v) => update('semesterTA', v)}
                placeholder="2 / 2024/2025"
              />
            </div>
          </section>

          <section className="space-y-3 border-t border-[#DCE5F4] pt-5">
            <h3 className="text-sm font-bold text-[#002060]">
              Pejabat dan Tanggal Rapor (TTD Basah)
            </h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field
                label="Nama Guru Kelas"
                value={settings.guruKelas}
                onChange={(v) => update('guruKelas', v)}
              />
              <Field
                label="Tempat dan Tanggal Rapor"
                value={settings.tempatTanggal}
                onChange={(v) => update('tempatTanggal', v)}
                placeholder="Pati, 21 Juni 2025"
              />
              <Field
                label="Jabatan Kepala Sekolah"
                value={settings.jabatanKepala}
                onChange={(v) => update('jabatanKepala', v)}
              />
              <Field
                label="Nama Kepala Sekolah"
                value={settings.kepalaSekolah}
                onChange={(v) => update('kepalaSekolah', v)}
              />
            </div>
          </section>
        </div>

        <div className="sticky bottom-0 flex flex-wrap items-center justify-between gap-3 border-t border-[#CBD7EA] bg-[#F4F7FB] px-6 py-3.5">
          <button
            type="button"
            onClick={() => onChange({ ...DEFAULT_SCHOOL_SETTINGS })}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md px-3 py-2 text-xs font-semibold text-[#475569] hover:bg-[#E4ECF7] hover:text-[#002060]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Kembalikan Default TK Tunas Harapan
          </button>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] rounded-md bg-[#002060] px-5 py-2 text-sm font-semibold text-white hover:bg-[#001747]"
          >
            Simpan dan Tutup
          </button>
        </div>
      </div>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-semibold text-[#334155]">{label}</span>
      <input
        type="text"
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="w-full min-h-[44px] rounded-md border border-[#CBD7EA] bg-white px-3 py-2 text-sm text-[#132238] placeholder:text-[#64748B] focus:border-[#1F56B3]"
      />
    </label>
  );
}
