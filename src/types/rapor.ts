export type AspectKey = 'agama' | 'jatiDiri' | 'literasi' | 'p5';

export interface SchoolSettings {
  kopLine1: string;
  kopLine2: string;
  kopLine3: string;
  kopAddress: string;
  kopEmail: string;
  namaSekolah: string;
  kelas: string;
  fase: string;
  semesterTA: string;
  guruKelas: string;
  kepalaSekolah: string;
  jabatanKepala: string;
  tempatTanggal: string;
}

export interface PhotoItem {
  id: string;
  dataUrl: string;
  width: number;
  height: number;
}

export interface StudentDraft {
  namaSiswa: string;
  namaPanggilan: string;
  tinggiBadan: string;
  beratBadan: string;
  narasi: Record<AspectKey, string>;
  fotos: Record<AspectKey, PhotoItem[]>;
  refleksiGuru: string;
  sakit: string;
  izin: string;
  tanpaKeterangan: string;
}

export interface AspectMeta {
  key: AspectKey;
  title: string;
  shortTitle: string;
  headerBg: string;
  headerText: string;
  iconPath?: string;
}
