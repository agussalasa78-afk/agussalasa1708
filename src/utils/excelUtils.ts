import * as XLSX from 'xlsx';
import { InitialStudentSeed } from '../data/initialStudents';
import {
  FIELD_LIMITS,
  MutasiKeluarRecord,
  MutasiMasukRecord,
  RombelStat,
  StudentRecord,
  WorkspaceConfig,
  clampString,
} from '../types/student';

export function formatDateIndo(dateStr: string): string {
  if (!dateStr) return '-';
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  const months = [
    'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
    'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des',
  ];
  const mIdx = parseInt(parts[1], 10) - 1;
  return `${parts[2]} ${months[mIdx] || parts[1]} ${parts[0]}`;
}

function normalizeHeader(cell: unknown): string {
  return String(cell ?? '').trim().toLowerCase().replace(/\s+/g, ' ');
}

function findColumnIndex(headers: string[], candidates: string[]): number {
  for (const cand of candidates) {
    const exact = headers.indexOf(cand);
    if (exact !== -1) return exact;
  }
  for (const cand of candidates) {
    const partial = headers.findIndex((h) => h.includes(cand));
    if (partial !== -1) return partial;
  }
  return -1;
}

export async function parseDapodikExcel(file: File): Promise<InitialStudentSeed[]> {
  const buffer = await file.arrayBuffer();
  const data = new Uint8Array(buffer);
  const workbook = XLSX.read(data, { type: 'array' });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) {
    throw new Error('File tidak memiliki lembar kerja (sheet).');
  }

  const worksheet = workbook.Sheets[firstSheetName];
  const rows = XLSX.utils.sheet_to_json<unknown[]>(worksheet, { header: 1, defval: '' });

  let headerRowIdx = -1;
  for (let i = 0; i < Math.min(rows.length, 20); i++) {
    const rowStr = (rows[i] || []).map(normalizeHeader);
    const hasName = rowStr.some((c) => c === 'nama' || c === 'nama peserta didik' || c === 'nama siswa');
    const hasClassOrGender = rowStr.some(
      (c) =>
        c === 'rombel saat ini' ||
        c === 'rombel' ||
        c === 'kelas' ||
        c === 'jk' ||
        c === 'jenis kelamin'
    );
    if (hasName && hasClassOrGender) {
      headerRowIdx = i;
      break;
    }
  }

  if (headerRowIdx === -1) {
    throw new Error(
      'Format header tidak dikenali. Pastikan terdapat kolom Nama serta JK atau Rombel Saat Ini.'
    );
  }

  const headers = (rows[headerRowIdx] || []).map(normalizeHeader);
  const colIdx = {
    nama: findColumnIndex(headers, ['nama peserta didik', 'nama siswa', 'nama']),
    rombel: findColumnIndex(headers, ['rombel saat ini', 'rombel', 'kelas']),
    nipd: findColumnIndex(headers, ['nipd', 'nis']),
    jk: findColumnIndex(headers, ['jk', 'jenis kelamin', 'kelamin']),
    nisn: findColumnIndex(headers, ['nisn']),
    tempatLahir: findColumnIndex(headers, ['tempat lahir']),
    tanggalLahir: findColumnIndex(headers, ['tanggal lahir', 'tgl lahir']),
    nik: findColumnIndex(headers, ['nik']),
    agama: findColumnIndex(headers, ['agama']),
    alamat: findColumnIndex(headers, ['alamat']),
    sekolahAsal: findColumnIndex(headers, ['sekolah asal', 'asal sekolah']),
  };

  const parsedStudents: InitialStudentSeed[] = [];

  for (let r = headerRowIdx + 1; r < rows.length; r++) {
    const row = rows[r] || [];
    const namaRaw = colIdx.nama >= 0 ? row[colIdx.nama] : '';
    const namaVal = clampString(namaRaw, FIELD_LIMITS.nama);
    const jkRaw = colIdx.jk >= 0 ? String(row[colIdx.jk] ?? '').trim().toUpperCase() : '';

    let jkNormalized: 'L' | 'P' | '' = '';
    if (jkRaw === 'L' || jkRaw.startsWith('LAKI')) jkNormalized = 'L';
    else if (jkRaw === 'P' || jkRaw.startsWith('PEREMPUAN')) jkNormalized = 'P';

    // Skips Dapodik sub-header row (Data Ayah/Ibu/Wali) or empty trailing rows
    if (!namaVal || !jkNormalized) continue;

    const rombelRaw = colIdx.rombel >= 0 ? row[colIdx.rombel] : '';
    const rombelVal = clampString(rombelRaw, FIELD_LIMITS.rombel, 'Tanpa Rombel');

    parsedStudents.push({
      id: `PD-${String(parsedStudents.length + 1).padStart(3, '0')}`,
      nama: namaVal,
      rombel: rombelVal,
      nipd: colIdx.nipd >= 0 ? clampString(row[colIdx.nipd], FIELD_LIMITS.nipd) : '',
      jk: jkNormalized,
      nisn: colIdx.nisn >= 0 ? clampString(row[colIdx.nisn], FIELD_LIMITS.nisn) : '',
      tempatLahir:
        colIdx.tempatLahir >= 0 ? clampString(row[colIdx.tempatLahir], FIELD_LIMITS.tempatLahir) : '',
      tanggalLahir:
        colIdx.tanggalLahir >= 0
          ? clampString(row[colIdx.tanggalLahir], FIELD_LIMITS.tanggalLahir)
          : '',
      nik: colIdx.nik >= 0 ? clampString(row[colIdx.nik], FIELD_LIMITS.nik) : '',
      agama: colIdx.agama >= 0 ? clampString(row[colIdx.agama], FIELD_LIMITS.agama) : '',
      alamat: colIdx.alamat >= 0 ? clampString(row[colIdx.alamat], FIELD_LIMITS.alamat) : '',
      sekolahAsal:
        colIdx.sekolahAsal >= 0 ? clampString(row[colIdx.sekolahAsal], FIELD_LIMITS.sekolahAsal) : '',
    });
  }

  if (parsedStudents.length === 0) {
    throw new Error('Tidak ditemukan baris data peserta didik yang valid di dalam file.');
  }

  return parsedStudents;
}

export function exportWorkbookToExcel(
  workspace: WorkspaceConfig | null,
  students: StudentRecord[],
  mutasiMasuk: MutasiMasukRecord[],
  mutasiKeluar: MutasiKeluarRecord[],
  rombelStats: RombelStat[]
): void {
  const wb = XLSX.utils.book_new();
  const schoolName = workspace?.schoolName || 'SD NEGERI SINDANGSARI 04';
  const district = workspace?.district || 'Kec. Cabangbungin, Kab. Bekasi';
  const capLimit = workspace?.rombelCapacityLimit || 32;

  // 1. REKAP_ROMBEL
  const rekapAoA: (string | number)[][] = [
    ['REKAPITULASI PESERTA DIDIK & MUTASI PER ROMBEL'],
    [`${schoolName} - ${district}`],
    ['Tanggal Cetak: ' + new Date().toLocaleDateString('id-ID', { dateStyle: 'full' })],
    [],
    [
      'No', 'Rombel',
      'Awal (L)', 'Awal (P)', 'Awal (Jml)',
      'Masuk (L)', 'Masuk (P)', 'Masuk (Jml)',
      'Keluar (L)', 'Keluar (P)', 'Keluar (Jml)',
      'Akhir (L)', 'Akhir (P)', 'Akhir (Jml)',
      'Status Kapasitas',
    ],
  ];

  const tot = { aL: 0, aP: 0, mL: 0, mP: 0, kL: 0, kP: 0, akL: 0, akP: 0 };
  rombelStats.forEach((s, i) => {
    tot.aL += s.awalL; tot.aP += s.awalP;
    tot.mL += s.masukL; tot.mP += s.masukP;
    tot.kL += s.keluarL; tot.kP += s.keluarP;
    tot.akL += s.akhirL; tot.akP += s.akhirP;
    rekapAoA.push([
      i + 1, s.rombel,
      s.awalL, s.awalP, s.awalTotal,
      s.masukL, s.masukP, s.masukTotal,
      s.keluarL, s.keluarP, s.keluarTotal,
      s.akhirL, s.akhirP, s.akhirTotal,
      s.akhirTotal > capLimit ? `Padat (>${capLimit})` : 'Ideal',
    ]);
  });

  rekapAoA.push([
    '', 'TOTAL KESELURUHAN',
    tot.aL, tot.aP, tot.aL + tot.aP,
    tot.mL, tot.mP, tot.mL + tot.mP,
    tot.kL, tot.kP, tot.kL + tot.kP,
    tot.akL, tot.akP, tot.akL + tot.akP,
    '',
  ]);
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rekapAoA), 'REKAP_ROMBEL');

  // 2. MUTASI_MASUK
  const masukAoA: (string | number)[][] = [
    [
      'No', 'Tanggal Masuk', 'No. Surat Pindah', 'Nama Siswa',
      'NISN', 'NIK', 'JK', 'Tempat Lahir', 'Tanggal Lahir',
      'Rombel Tujuan', 'Sekolah Asal', 'Alasan Pindah',
    ],
  ];
  mutasiMasuk.forEach((m, i) => {
    masukAoA.push([
      i + 1, m.tanggal, m.noSurat, m.nama,
      m.nisn, m.nik, m.jk, m.tempatLahir, m.tanggalLahir,
      m.rombel, m.sekolahAsal, m.alasan,
    ]);
  });
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(masukAoA), 'MUTASI_MASUK');

  // 3. MUTASI_KELUAR
  const keluarAoA: (string | number)[][] = [
    [
      'No', 'Tanggal Keluar', 'No. Surat Pindah', 'Nama Siswa',
      'NISN', 'NIK', 'JK', 'Rombel Asal', 'Jenis Mutasi',
      'Sekolah Tujuan', 'Alasan Keluar',
    ],
  ];
  mutasiKeluar.forEach((k, i) => {
    keluarAoA.push([
      i + 1, k.tanggal, k.noSurat, k.nama,
      k.nisn, k.nik, k.jk, k.rombel, k.jenis,
      k.sekolahTujuan, k.alasan,
    ]);
  });
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(keluarAoA), 'MUTASI_KELUAR');

  // 4. MASTER_PD
  const keluarIds = new Set(mutasiKeluar.map((k) => k.studentId));
  const masterAoA: (string | number)[][] = [
    [
      'No', 'Nama Peserta Didik', 'Rombel Saat Ini', 'NIPD',
      'JK', 'NISN', 'Tempat Lahir', 'Tanggal Lahir', 'NIK',
      'Alamat', 'Sekolah Asal', 'Status Keaktifan',
    ],
  ];
  students.forEach((s, i) => {
    masterAoA.push([
      i + 1, s.nama, s.rombel, s.nipd,
      s.jk, s.nisn, s.tempatLahir, s.tanggalLahir, s.nik,
      s.alamat, s.sekolahAsal,
      keluarIds.has(s.id) ? 'Mutasi Keluar' : 'Aktif',
    ]);
  });
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(masterAoA), 'MASTER_PD');

  const safeSlug = schoolName.replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_|_$/g, '');
  const fileName = `Mutasi_Rekap_${safeSlug}_${new Date().toISOString().slice(0, 10)}.xlsx`;
  XLSX.writeFile(wb, fileName);
}
