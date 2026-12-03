export type Gender = 'L' | 'P';

export type JenisMutasiKeluar =
  | 'Pindah Sekolah'
  | 'Mengundurkan Diri'
  | 'Lulus'
  | 'Lainnya';

export type MutationSourceType = 'Dapodik' | 'Mutasi Masuk';

export interface WorkspaceConfig {
  ownerId: string;
  schoolName: string;
  district: string;
  lastSyncSource: string;
  rombelCapacityLimit: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface StudentRecord {
  id: string;
  ownerId: string;
  nama: string;
  rombel: string;
  nipd: string;
  jk: Gender;
  nisn: string;
  tempatLahir: string;
  tanggalLahir: string;
  nik: string;
  agama: string;
  alamat: string;
  sekolahAsal: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface MutasiMasukRecord {
  id: string;
  ownerId: string;
  tanggal: string;
  noSurat: string;
  nama: string;
  nisn: string;
  nik: string;
  jk: Gender;
  rombel: string;
  tempatLahir: string;
  tanggalLahir: string;
  sekolahAsal: string;
  alasan: string;
  createdAt?: unknown;
}

export interface MutasiKeluarRecord {
  id: string;
  ownerId: string;
  studentId: string;
  sourceType: MutationSourceType;
  nama: string;
  nisn: string;
  nik: string;
  jk: Gender;
  rombel: string;
  tanggal: string;
  noSurat: string;
  jenis: JenisMutasiKeluar;
  sekolahTujuan: string;
  alasan: string;
  createdAt?: unknown;
}

export interface RombelStat {
  rombel: string;
  awalL: number;
  awalP: number;
  awalTotal: number;
  masukL: number;
  masukP: number;
  masukTotal: number;
  keluarL: number;
  keluarP: number;
  keluarTotal: number;
  akhirL: number;
  akhirP: number;
  akhirTotal: number;
}

export interface ActiveStudentOption {
  id: string;
  nama: string;
  rombel: string;
  jk: Gender;
  nisn: string;
  nik: string;
  sourceType: MutationSourceType;
}

// Blueprint Validation Constants (synchronized with firebase-blueprint.json & firestore.rules)
export const FIELD_LIMITS = {
  id: 128,
  schoolName: 150,
  district: 150,
  lastSyncSource: 200,
  nama: 150,
  rombel: 50,
  nipd: 30,
  nisn: 20,
  tempatLahir: 80,
  tanggalLahir: 20,
  nik: 25,
  agama: 30,
  alamat: 250,
  sekolahAsal: 150,
  sekolahTujuan: 150,
  tanggal: 20,
  noSurat: 80,
  alasan: 250,
} as const;

export const VALID_ID_REGEX = /^[a-zA-Z0-9_-]+$/;

export function clampString(value: unknown, maxLen: number, fallback = ''): string {
  const str = String(value ?? fallback).trim();
  if (!str) return fallback;
  return str.length > maxLen ? str.slice(0, maxLen) : str;
}

export function sanitizeId(raw: string, prefix = 'REC'): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, FIELD_LIMITS.id);
  if (cleaned && VALID_ID_REGEX.test(cleaned)) {
    return cleaned;
  }
  return `${prefix}-${Date.now()}`;
}
