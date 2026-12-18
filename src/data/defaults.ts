import type { AspectKey, AspectMeta, SchoolSettings, StudentDraft } from '../types/rapor';

export const ASPECT_LIST: AspectMeta[] = [
  {
    key: 'agama',
    title: 'Nilai Agama dan Budi Pekerti',
    shortTitle: 'Agama & Budi Pekerti',
    headerBg: '#B4C6E7',
    headerText: '#000000',
    iconPath: '/template/assets/icon-agama.png',
  },
  {
    key: 'jatiDiri',
    title: 'Jati Diri',
    shortTitle: 'Jati Diri',
    headerBg: '#B4C6E7',
    headerText: '#000000',
    iconPath: '/template/assets/icon-jatidiri.png',
  },
  {
    key: 'literasi',
    title: 'Dasar Literasi dan STEAM',
    shortTitle: 'Literasi & STEAM',
    headerBg: '#B4C6E7',
    headerText: '#000000',
    iconPath: '/template/assets/icon-literasi.png',
  },
  {
    key: 'p5',
    title: 'Kokurikuler',
    shortTitle: 'Kokurikuler',
    headerBg: '#002060',
    headerText: '#FFFFFF',
  },
];

export const DEFAULT_SCHOOL_SETTINGS: SchoolSettings = {
  kopLine1: 'PEMERINTAH KABUPATEN PATI',
  kopLine2: 'DINAS PENDIDIKAN KECAMATAN GUNUNGWUNGKAL',
  kopLine3: 'TAMAN KANAK-KANAK TUNAS HARAPAN GILING',
  kopAddress: 'Alamat : Desa Giling Kecamatan Gunungwungkal Kabupaten Pati',
  kopEmail: 'Email: tktunasharapan56@gmail.com',
  namaSekolah: 'TK Tunas Harapan Giling',
  kelas: 'TK B',
  fase: 'Fondasi',
  semesterTA: '2 / 2024/2025',
  guruKelas: 'Supriyati, S.Pd.',
  kepalaSekolah: 'Hani Musriatun, S.Pd.',
  jabatanKepala: 'Kepala TK TUNAS HARAPAN GILING',
  tempatTanggal: 'Pati, 21 Juni 2025',
};

export const EMPTY_STUDENT_DRAFT: StudentDraft = {
  namaSiswa: '',
  namaPanggilan: '',
  tinggiBadan: '',
  beratBadan: '',
  narasi: {
    agama: '',
    jatiDiri: '',
    literasi: '',
    p5: '',
  },
  fotos: {
    agama: [],
    jatiDiri: [],
    literasi: [],
    p5: [],
  },
  refleksiGuru: '',
  sakit: '-',
  izin: '-',
  tanpaKeterangan: '-',
};

export interface NarrativeTemplate {
  label: string;
  text: string;
}

export const NARRATIVE_TEMPLATES: Record<AspectKey | 'refleksiGuru', NarrativeTemplate[]> = {
  agama: [
    {
      label: 'Berkembang Baik (Lengkap)',
      text: 'Alhamdulillah Ananda {nama} pada perkembangan Nilai Agama dan Budi Pekerti akhir semester ini sudah menunjukkan perkembangan yang baik di lingkungan sekolah. Ananda {nama} mampu mengucapkan dan menghafal beberapa surah pendek serta doa-doa harian di sekolah (doa sebelum dan sesudah belajar, doa sebelum dan sesudah makan, doa mau tidur dan bangun tidur), serta mengenal rukun Islam. Ananda {nama} mampu membedakan perilaku baik dan buruk, bersikap sopan, mau mengantre saat mencuci tangan, bergantian mainan bersama teman, serta aktif menjaga kebersihan diri dan lingkungan. Ananda {nama} juga melaksanakan praktik ibadah sholat di sekolah dengan tertib. Di jenjang berikutnya, orang tua dan guru dapat terus mendampingi pembiasaan ibadah harian dan pengenalan huruf Hijaiyah sesuai usia anak.',
    },
    {
      label: 'Berkembang Sesuai Harapan (Ringkas)',
      text: 'Alhamdulillah Ananda {nama} menunjukkan perkembangan yang baik dalam Nilai Agama dan Budi Pekerti. Ananda {nama} terbiasa mengucap salam, berdoa sebelum dan sesudah kegiatan, serta hafal beberapa doa harian dan surah pendek. Ananda {nama} juga bersikap ramah, menyayangi teman, mau berbagi mainan, dan menjaga kebersihan kelas bersama. Di rumah, orang tua dapat terus menguatkan pembiasaan doa harian dan sikap santun.',
    },
    {
      label: 'Perlu Penguatan Pembiasaan',
      text: 'Alhamdulillah Ananda {nama} mulai menunjukkan perkembangan dalam Nilai Agama dan Budi Pekerti. Ananda {nama} mau mengikuti kegiatan berdoa bersama dan mulai mengenal doa-doa harian sederhana dengan bimbingan guru. Ananda {nama} juga belajar untuk bersabar saat mengantre dan berbagi bersama teman. Dukungan dan pembiasaan rutin di rumah akan sangat membantu Ananda {nama} semakin percaya diri.',
    },
  ],
  jatiDiri: [
    {
      label: 'Mandiri & Aktif (Lengkap)',
      text: 'Alhamdulillah Ananda {nama} pada perkembangan Jati Diri menunjukkan kemampuan menjaga kebersihan dengan membuang sampah pada tempatnya serta mulai menyukai makanan sehat dan bergizi (sayur, buah, dan lauk bergizi) saat makan bersama teman-teman. Ananda {nama} aktif mengikuti senam dan aktivitas fisik pagi, mampu menjaga keamanan saat bermain, serta menunjukkan kemandirian dengan memakai dan melepas sepatu sendiri, makan bekal sendiri, dan membereskan mainan setelah selesai bermain. Ananda {nama} juga mulai mampu mengenali dan mengelola emosinya dengan sabar serta penuh percaya diri. Selain itu, Ananda {nama} antusias mengikuti peringatan hari besar nasional di sekolah sebagai wujud rasa cinta tanah air.',
    },
    {
      label: 'Ceria & Percaya Diri (Ringkas)',
      text: 'Alhamdulillah Ananda {nama} menunjukkan perkembangan Jati Diri yang positif. Ananda {nama} mampu melakukan kegiatan merawat diri secara mandiri seperti mencuci tangan, memakai sepatu sendiri, dan merapikan perlengkapan sekolah. Ananda {nama} juga mudah bergaul, percaya diri saat tampil di depan teman-teman, serta aktif dalam kegiatan motorik kasar di pagi hari.',
    },
    {
      label: 'Mulai Tumbuh Kemandirian',
      text: 'Alhamdulillah Ananda {nama} mulai menunjukkan kemandirian dan keberanian dalam kegiatan sehari-hari di sekolah. Dengan motivasi dari guru, Ananda {nama} mau mencoba membereskan mainan sendiri, makan bekal bersama teman, dan mengikuti aktivitas fisik pagi. Orang tua dapat terus memberikan ruang latihan kemandirian sederhana di rumah agar rasa percaya diri Ananda {nama} semakin berkembang.',
    },
  ],
  literasi: [
    {
      label: 'Siap SD / Berkembang Baik (Lengkap)',
      text: 'Alhamdulillah Ananda {nama} terlihat mampu menulis namanya sendiri serta beberapa kata sederhana yang sering ditemui sehari-hari. Ketika guru bercerita, Ananda {nama} responsif menjawab pertanyaan, berani mengemukakan pendapat, dan bertanya dengan kalimat sederhana. Ananda {nama} sudah mulai belajar mengeja kata sederhana, mengenal warna, bentuk geometri, angka 1–10, serta memahami konsep perbandingan (panjang–pendek, besar–kecil, tipis–tebal, jauh–dekat). Secara umum guru sangat bangga dengan semangat belajar Ananda {nama}.',
    },
    {
      label: 'Kreatif & Komunikatif (Ringkas)',
      text: 'Alhamdulillah Ananda {nama} menunjukkan ketertarikan yang tinggi pada kegiatan literasi dan STEAM. Ananda {nama} senang mendengarkan cerita, mampu menceritakan kembali isi gambar dengan bahasanya sendiri, mengenal huruf dan angka 1–10, serta antusias saat bereksplorasi membuat karya seni dan menyusun balok bersama teman-teman.',
    },
    {
      label: 'Eksplorasi Dasar',
      text: 'Alhamdulillah Ananda {nama} mulai menunjukkan minat pada kegiatan mengenal huruf, angka, warna, dan bentuk melalui permainan. Ananda {nama} senang menggambar, mewarnai, serta mencoba menjawab pertanyaan sederhana dari guru. Membacakan buku cerita bergambar secara rutin di rumah akan semakin memperkaya kosakata dan rasa ingin tahu Ananda {nama}.',
    },
  ],
  p5: [
    {
      label: 'Tema Tanaman / Outing Class (Contoh Isian)',
      text: 'Diskripsi Kegiatan\nPada tema tanaman anak-anak Tk Tunas Harapan melakukan kegiatan menanam cabe di acara outingclass.Anak- anak diajak untuk mengenal macam - macam tanaman,perawatan tanaman,menyiram tanaman,melalui kegiatan ini anak belajar,bahwa tanaman membutuhkan air,cahaya matahari,dan perawatan agar tumbuh dengan baik,anak juga diajarkan untuk mencintai lingkungan dan memanfaatkan hasil tanaman untuk kebutuhan sehari-hari.',
    },
    {
      label: 'Kokurikuler Barang Bekas / Lingkungan',
      text: 'Alhamdulillah Ananda {nama} pada kegiatan Kokurikuler ikut berpartisipasi aktif memanfaatkan barang bekas (seperti kardus, kertas, gelas plastik, dan botol bekas) untuk membuat karya permainan sederhana dan ecobrick bersama teman-teman. Melalui kegiatan ini, Ananda {nama} belajar bergotong royong, bernalar kritis, peduli terhadap lingkungan sekitar, serta bekerja sama dalam kelompok.',
    },
    {
      label: 'Kokurikuler Gotong Royong & Kreativitas (Ringkas)',
      text: 'Alhamdulillah Ananda {nama} sangat antusias mengikuti kegiatan Kokurikuler di sekolah. Ananda {nama} mampu bekerja sama dengan teman satu kelompok, berbagi tugas dengan tertib, dan menghasilkan karya kreatif dari bahan sederhana di sekitar. Kegiatan ini menumbuhkan karakter gotong royong, kreatif, dan peduli lingkungan pada diri Ananda {nama}.',
    },
  ],
  refleksiGuru: [
    {
      label: 'Refleksi Umum TK (Sesuai Template)',
      text: 'Pada anak usia dini, bisa membaca, menulis, dan berhitung bukanlah satu-satunya indikator anak dikatakan berhasil; melainkan anak dapat bersosialisasi dengan temannya, dapat mengelola emosinya, dapat menunjukkan sikap percaya diri, dapat menalar peristiwa sehari-hari dalam pembelajaran, serta dapat memahami perbuatan baik dan tidak baik merupakan sebuah keberhasilan yang utama bagi anak usia dini.',
    },
    {
      label: 'Refleksi Apresiasi & Sinergi Orang Tua',
      text: 'Terima kasih atas kerja sama dan dukungan Ayah/Bunda selama satu semester ini. Ananda {nama} adalah anak yang ceria, penuh semangat, dan memiliki potensi yang luar biasa. Mari kita terus dampingi tumbuh kembang Ananda {nama} dengan penuh kasih sayang, kesabaran, dan pembiasaan positif di rumah maupun di sekolah.',
    },
  ],
};
