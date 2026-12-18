# DESIGN.md — Generator Rapor TK Tunas Harapan Giling

## Direction
- **Identity:** Buku Rapor Biru Dinas (Selaras dengan tema biru pada `Template/contoh_file.docx`).
- **Personality:** Rapi, cerah, tenang, dan konsisten antara antarmuka pengisian dengan dokumen rapor cetak.
- **Dial:** `ENERGY 2 / RHYTHM 2 / MOTION 1`

## Palette (Diambil langsung dari tema rapor `contoh_file.docx`)
- **Neutrals:** Canvas `#F4F7FB`, Paper `#FFFFFF`, Preview Desk `#E4ECF7`, Border `#CBD7EA`, Primary Ink `#132238`, Secondary Ink `#475569`
- **Core 1 (Navy P5 Rapor):** `#002060` / hover `#001747` (struktur utama & tombol Unduh DOCX)
- **Core 2 (Biru Langit Rapor):** `#B4C6E7` / tint `#EAF0FA` (aksen header lembut & garis ganda)
- **Supporting (Hijau Refleksi):** `#235D43` (status terisi & tombol Unduh PDF, selaras dengan `#E2EFD9` di rapor)
- **Deliberate Accent (Biru Aktif):** `#1F56B3` (penomoran bab `01`–`03`, indikator tab aktif, dan fokus keyboard)

## Typography
- **Website UI & Headings:** `Manrope` (dipilih langsung oleh pengguna: geometris hangat, sangat jelas untuk formulir dan judul)
- **A4 Print Sheet:** `Archivo Narrow` / `Arial Narrow` (mengikuti template `contoh_file.docx`)

## Identity Motif & Rhythm
- Garis ganda (`double rule`) biru lembut khas kop surat rapor + penomoran bab (`01`, `02`, `03`).
- Variasi komposisi antar bagian: buku induk datar untuk Identitas, lembar folio bernomor untuk 4 Aspek, dan rekap buku absen menyatu untuk Refleksi & Kehadiran.
- Bayangan (`box-shadow`) hanya digunakan pada lembaran kertas A4 di atas meja pratinjau.
