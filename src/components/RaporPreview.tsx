import { forwardRef } from 'react';
import { ASPECT_LIST } from '../data/defaults';
import type { AspectMeta, PhotoItem, SchoolSettings, StudentDraft } from '../types/rapor';

interface Props {
  settings: SchoolSettings;
  draft: StudentDraft;
}

const BORDER_COLOR = '#000000';

export const RaporPreview = forwardRef<HTMLDivElement, Props>(function RaporPreview(
  { settings, draft },
  ref
) {
  const [agama, jatiDiri, literasi, p5] = ASPECT_LIST;

  return (
    <div ref={ref} className="inline-block">
      {/* HALAMAN 1: Kop Surat + Identitas + Agama + Jati Diri */}
      <article
        id="preview-page-1"
        className="rapor-sheet scroll-mt-4"
        style={{ boxShadow: '0 10px 25px rgba(30,29,26,0.14)' }}
      >
        <Watermark />
        <div className="rapor-content">
          {/* Kop Surat */}
          <header
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              paddingBottom: '10px',
              marginBottom: '14px',
              borderBottom: '3px double #000000',
            }}
          >
            <img
              src="/template/assets/logo.png"
              alt="Logo TK"
              style={{ width: '21mm', height: '21mm', objectFit: 'contain', flexShrink: 0 }}
            />
            <div
              style={{
                flex: 1,
                textAlign: 'center',
                paddingRight: '14px',
                lineHeight: 1.25,
                fontFamily: "'Times New Roman', Times, serif",
              }}
            >
              <div style={{ fontSize: '14pt', fontWeight: 400 }}>{settings.kopLine1}</div>
              <div style={{ fontSize: '12pt', fontWeight: 400 }}>{settings.kopLine2}</div>
              <div style={{ fontSize: '14pt', fontWeight: 700 }}>{settings.kopLine3}</div>
              <div style={{ fontSize: '12pt', fontWeight: 400, fontStyle: 'italic' }}>
                {settings.kopAddress}
              </div>
              <div style={{ fontSize: '12pt', fontWeight: 400, fontStyle: 'italic' }}>
                {settings.kopEmail}
              </div>
            </div>
          </header>

          {/* Tabel Identitas Siswa (Div-based grid so html2canvas aligns text cleanly) */}
          <div
            style={{
              border: `1px solid ${BORDER_COLOR}`,
              marginBottom: '14px',
              backgroundColor: 'rgba(255,255,255,0.94)',
              fontSize: '10.5pt',
            }}
          >
            <div
              style={{
                backgroundColor: '#D5DCE4',
                borderBottom: `1px solid ${BORDER_COLOR}`,
                padding: '7px 10px 9px 10px',
                textAlign: 'center',
                fontWeight: 700,
                fontSize: '12.5pt',
                lineHeight: 1.2,
              }}
            >
              Laporan Perkembangan Anak Didik
            </div>

            <IdentityRow
              leftLabel="Nama sekolah"
              leftValue={settings.namaSekolah}
              rightLabel="Kelas"
              rightValue={settings.kelas}
            />
            <IdentityRow
              leftLabel="Nama siswa"
              leftValue={(draft.namaSiswa || '-').toUpperCase()}
              leftBold
              rightLabel="Fase"
              rightValue={settings.fase}
            />
            <IdentityRow
              leftLabel="Semester / TA"
              leftValue={settings.semesterTA}
              rightLabel="Tinggi Badan"
              rightValue={draft.tinggiBadan ? `${draft.tinggiBadan} Cm` : '- Cm'}
            />
            <IdentityRow
              leftLabel="Guru Kelas"
              leftValue={settings.guruKelas}
              rightLabel="Berat Badan"
              rightValue={draft.beratBadan ? `${draft.beratBadan} Kg` : '- Kg'}
              isLast
            />
          </div>

          {/* Aspek 1 & 2 */}
          <AspectPreviewBlock
            aspect={agama}
            narasi={draft.narasi.agama}
            fotos={draft.fotos.agama}
          />
          <div style={{ height: '14px' }} />
          <AspectPreviewBlock
            aspect={jatiDiri}
            narasi={draft.narasi.jatiDiri}
            fotos={draft.fotos.jatiDiri}
          />
        </div>
      </article>

      {/* HALAMAN 2: Literasi & STEAM + Kokurikuler */}
      <article
        id="preview-page-2"
        className="rapor-sheet scroll-mt-4"
        style={{ boxShadow: '0 10px 25px rgba(30,29,26,0.14)' }}
      >
        <Watermark />
        <div className="rapor-content">
          <AspectPreviewBlock
            aspect={literasi}
            narasi={draft.narasi.literasi}
            fotos={draft.fotos.literasi}
          />
          <div style={{ height: '16px' }} />
          <AspectPreviewBlock aspect={p5} narasi={draft.narasi.p5} fotos={draft.fotos.p5} />
        </div>
      </article>

      {/* HALAMAN 3: Refleksi Guru + Refleksi Orang Tua + Absensi + Tanda Tangan */}
      <article
        id="preview-page-3"
        className="rapor-sheet scroll-mt-4"
        style={{ boxShadow: '0 10px 25px rgba(30,29,26,0.14)' }}
      >
        <Watermark />
        <div className="rapor-content">
          <div
            style={{
              border: `1px solid ${BORDER_COLOR}`,
              backgroundColor: 'rgba(255,255,255,0.94)',
              fontSize: '10.5pt',
            }}
          >
            {/* Refleksi Guru */}
            <SectionBanner
              title="Refleksi Guru"
              bg="#E2EFD9"
              color="#000000"
              iconPath="/template/assets/icon-refleksi.png"
            />
            <div
              style={{
                padding: '10px 14px 14px 14px',
                minHeight: '28mm',
                textAlign: 'justify',
                textIndent: draft.refleksiGuru ? '10mm' : undefined,
                lineHeight: 1.5,
                whiteSpace: 'pre-line',
                borderBottom: `1px solid ${BORDER_COLOR}`,
              }}
            >
              {draft.refleksiGuru || (
                <span style={{ color: '#9CA3AF', fontStyle: 'italic' }}>
                  Belum ada refleksi guru.
                </span>
              )}
            </div>

            {/* Refleksi Orang Tua */}
            <SectionBanner
              title="Refleksi Orang Tua"
              bg="#E2EFD9"
              color="#000000"
              iconPath="/template/assets/icon-refleksi.png"
            />
            <div
              style={{
                padding: '14px 14px 18px 14px',
                borderBottom: `1px solid ${BORDER_COLOR}`,
                backgroundColor: '#FFFFFF',
              }}
            >
              {Array.from({ length: 5 }).map((_, idx) => (
                <div
                  key={idx}
                  style={{
                    height: '24px',
                    borderBottom: '1px dotted #6B7280',
                  }}
                />
              ))}
            </div>

            {/* Ketidakhadiran */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr 1fr',
                borderBottom: `1px solid ${BORDER_COLOR}`,
                fontWeight: 700,
                textAlign: 'center',
              }}
            >
              <div
                style={{
                  backgroundColor: '#FF99FF',
                  borderRight: `1px solid ${BORDER_COLOR}`,
                  padding: '6px 8px 8px 8px',
                }}
              >
                Sakit
              </div>
              <div
                style={{
                  backgroundColor: '#BDD6EE',
                  borderRight: `1px solid ${BORDER_COLOR}`,
                  padding: '6px 8px 8px 8px',
                }}
              >
                Izin
              </div>
              <div style={{ backgroundColor: '#FFD966', padding: '6px 8px 8px 8px' }}>
                Tanpa Keterangan
              </div>
            </div>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr 1fr',
                textAlign: 'center',
                backgroundColor: '#FFFFFF',
              }}
            >
              <div
                style={{
                  borderRight: `1px solid ${BORDER_COLOR}`,
                  padding: '7px 8px 9px 8px',
                }}
              >
                {draft.sakit || '-'}
              </div>
              <div
                style={{
                  borderRight: `1px solid ${BORDER_COLOR}`,
                  padding: '7px 8px 9px 8px',
                }}
              >
                {draft.izin || '-'}
              </div>
              <div style={{ padding: '7px 8px 9px 8px' }}>{draft.tanpaKeterangan || '-'}</div>
            </div>
          </div>

          {/* Tanda Tangan */}
          <div style={{ marginTop: '36px', fontSize: '11.5pt', lineHeight: 1.45 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '32px' }}>
              <div style={{ textAlign: 'center' }}>
                <div>Mengetahui,</div>
                <div>Orang Tua / Walimurid</div>
                <div style={{ height: '68px' }} />
                <div>…………………………………</div>
              </div>
              <div style={{ textAlign: 'center' }}>
                <div>{settings.tempatTanggal}</div>
                <div>Guru Kelas</div>
                <div style={{ height: '68px' }} />
                <div style={{ fontWeight: 700 }}>{settings.guruKelas}</div>
              </div>
            </div>

            <div style={{ marginTop: '28px', textAlign: 'center' }}>
              <div>Mengetahui,</div>
              <div>{settings.jabatanKepala}</div>
              <div style={{ height: '68px' }} />
              <div style={{ fontWeight: 700 }}>{settings.kepalaSekolah}</div>
            </div>
          </div>
        </div>
      </article>
    </div>
  );
});

function Watermark() {
  return (
    <div className="rapor-watermark" aria-hidden="true">
      <img
        src="/template/assets/page-border.png"
        alt=""
        style={{ width: '92mm', height: 'auto', opacity: 0.075, filter: 'grayscale(20%)' }}
      />
    </div>
  );
}

function IdentityRow({
  leftLabel,
  leftValue,
  leftBold,
  rightLabel,
  rightValue,
  isLast,
}: {
  leftLabel: string;
  leftValue: string;
  leftBold?: boolean;
  rightLabel: string;
  rightValue: string;
  isLast?: boolean;
}) {
  const cellPad = { padding: '5px 8px 7px 8px', lineHeight: 1.3 };
  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: '19% 36% 21% 24%',
        borderBottom: isLast ? 'none' : `1px solid ${BORDER_COLOR}`,
      }}
    >
      <div style={{ ...cellPad, borderRight: `1px solid ${BORDER_COLOR}` }}>{leftLabel}</div>
      <div
        style={{
          ...cellPad,
          borderRight: `1px solid ${BORDER_COLOR}`,
          fontWeight: leftBold ? 700 : 400,
        }}
      >
        {leftValue}
      </div>
      <div style={{ ...cellPad, borderRight: `1px solid ${BORDER_COLOR}` }}>{rightLabel}</div>
      <div style={cellPad}>{rightValue}</div>
    </div>
  );
}

function SectionBanner({
  title,
  bg,
  color,
  iconPath,
}: {
  title: string;
  bg: string;
  color: string;
  iconPath?: string;
}) {
  return (
    <div
      style={{
        position: 'relative',
        backgroundColor: bg,
        color,
        borderBottom: `1px solid ${BORDER_COLOR}`,
        height: '13mm',
        lineHeight: '13mm',
        padding: '0 44px',
        textAlign: 'center',
        fontWeight: 700,
        fontSize: '12pt',
        whiteSpace: 'nowrap',
        overflow: 'hidden',
      }}
    >
      {iconPath && (
        <img
          src={iconPath}
          alt=""
          style={{
            position: 'absolute',
            left: '10px',
            top: '50%',
            transform: 'translateY(-50%)',
            width: '36px',
            height: '36px',
            objectFit: 'contain',
          }}
        />
      )}
      <span>{title}</span>
    </div>
  );
}

function AspectPreviewBlock({
  aspect,
  narasi,
  fotos,
}: {
  aspect: AspectMeta;
  narasi: string;
  fotos: PhotoItem[];
}) {
  return (
    <div
      style={{
        border: `1px solid ${BORDER_COLOR}`,
        backgroundColor: 'rgba(255,255,255,0.94)',
        fontSize: '10pt',
      }}
    >
      <SectionBanner
        title={aspect.title}
        bg={aspect.headerBg}
        color={aspect.headerText}
        iconPath={aspect.iconPath}
      />
      <div
        style={{
          padding: '8px 14px 12px 14px',
          textAlign: 'justify',
          textIndent: narasi ? '9mm' : undefined,
          lineHeight: 1.42,
          whiteSpace: 'pre-line',
          wordBreak: 'break-word',
          borderBottom: fotos.length > 0 ? `1px solid ${BORDER_COLOR}` : 'none',
        }}
      >
        {narasi || (
          <span style={{ color: '#9CA3AF', fontStyle: 'italic' }}>
            Narasi {aspect.title} belum diisi.
          </span>
        )}
      </div>
      {fotos.length > 0 && (
        <div style={{ padding: '8px 10px 10px 10px', backgroundColor: '#FFFFFF' }}>
          <PhotoGridPreview fotos={fotos} />
        </div>
      )}
    </div>
  );
}

function PhotoGridPreview({ fotos }: { fotos: PhotoItem[] }) {
  const frameStyle = {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  };
  const baseImgStyle = {
    border: '1px solid #CBD5E1',
    objectFit: 'contain' as const,
    display: 'block',
    maxWidth: '100%',
    width: 'auto',
  };

  if (fotos.length === 1) {
    return (
      <div style={frameStyle}>
        <img
          src={fotos[0].dataUrl}
          alt="Dokumentasi 1"
          style={{ ...baseImgStyle, maxHeight: '52mm' }}
        />
      </div>
    );
  }
  if (fotos.length === 2) {
    return (
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
        {fotos.map((f, i) => (
          <div key={f.id} style={frameStyle}>
            <img
              src={f.dataUrl}
              alt={`Dokumentasi ${i + 1}`}
              style={{ ...baseImgStyle, maxHeight: '46mm' }}
            />
          </div>
        ))}
      </div>
    );
  }
  if (fotos.length === 3) {
    return (
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px' }}>
        {fotos.map((f, i) => (
          <div key={f.id} style={frameStyle}>
            <img
              src={f.dataUrl}
              alt={`Dokumentasi ${i + 1}`}
              style={{ ...baseImgStyle, maxHeight: '42mm' }}
            />
          </div>
        ))}
      </div>
    );
  }
  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
      {fotos.slice(0, 4).map((f, i) => (
        <div key={f.id} style={frameStyle}>
          <img
            src={f.dataUrl}
            alt={`Dokumentasi ${i + 1}`}
            style={{ ...baseImgStyle, maxHeight: '42mm' }}
          />
        </div>
      ))}
    </div>
  );
}
