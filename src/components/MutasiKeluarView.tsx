import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  LogOut,
  RotateCcw,
  Search,
  UserCheck,
  UserMinus,
  XCircle,
} from 'lucide-react';
import { useStudents } from '../context/StudentContext';
import { ActiveStudentOption, JenisMutasiKeluar } from '../types/student';
import { formatDateIndo } from '../utils/excelUtils';

export function MutasiKeluarView() {
  const { activeStudents, mutasiKeluar, addMutasiKeluar, cancelMutasiKeluar, showToast } =
    useStudents();

  const today = new Date().toISOString().slice(0, 10);
  const [searchStudent, setSearchStudent] = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState<ActiveStudentOption | null>(null);

  const [tanggal, setTanggal] = useState(today);
  const [noSurat, setNoSurat] = useState('');
  const [jenis, setJenis] = useState<JenisMutasiKeluar>('Pindah Sekolah');
  const [sekolahTujuan, setSekolahTujuan] = useState('');
  const [alasan, setAlasan] = useState('');
  const [saving, setSaving] = useState(false);

  const [tableSearch, setTableSearch] = useState('');
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const autocompleteMatches = useMemo(() => {
    const q = searchStudent.trim().toLowerCase();
    if (!q) return activeStudents.slice(0, 25);
    return activeStudents
      .filter(
        (s) =>
          s.nama.toLowerCase().includes(q) ||
          (s.nisn && s.nisn.toLowerCase().includes(q)) ||
          s.rombel.toLowerCase().includes(q)
      )
      .slice(0, 30);
  }, [activeStudents, searchStudent]);

  const filteredRegister = useMemo(() => {
    const q = tableSearch.trim().toLowerCase();
    if (!q) return mutasiKeluar;
    return mutasiKeluar.filter(
      (k) =>
        k.nama.toLowerCase().includes(q) ||
        k.sekolahTujuan.toLowerCase().includes(q) ||
        k.rombel.toLowerCase().includes(q)
    );
  }, [mutasiKeluar, tableSearch]);

  const handleSelectStudent = (student: ActiveStudentOption) => {
    setSelectedStudent(student);
    setSearchStudent(student.nama);
    setDropdownOpen(false);
  };

  const clearSelected = () => {
    setSelectedStudent(null);
    setSearchStudent('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent) {
      showToast('Silakan pilih siswa aktif dari daftar pencarian terlebih dahulu.', 'error');
      return;
    }
    if (!sekolahTujuan.trim()) return;

    setSaving(true);
    try {
      await addMutasiKeluar({
        student: selectedStudent,
        tanggal,
        noSurat,
        jenis,
        sekolahTujuan,
        alasan,
      });
      clearSelected();
      setTanggal(today);
      setNoSurat('');
      setJenis('Pindah Sekolah');
      setSekolahTujuan('');
      setAlasan('');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Form Mutasi Keluar */}
      <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 sm:p-6">
        <div className="flex items-center gap-3 pb-4 mb-5 border-b border-slate-100">
          <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-700 flex items-center justify-center shrink-0">
            <UserMinus className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">Catat Mutasi Keluar</h2>
            <p className="text-xs text-slate-500">
              Pilih siswa aktif dari database Dapodik atau Mutasi Masuk
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Autocomplete Search */}
          <div className="relative" ref={wrapperRef}>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Cari &amp; Pilih Siswa Aktif <span className="text-rose-600">*</span>
            </label>
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                autoComplete="off"
                value={searchStudent}
                onFocus={() => setDropdownOpen(true)}
                onChange={(e) => {
                  setSearchStudent(e.target.value);
                  setDropdownOpen(true);
                  if (selectedStudent && e.target.value !== selectedStudent.nama) {
                    setSelectedStudent(null);
                  }
                }}
                placeholder="Ketik nama siswa, NISN, atau kelas..."
                className="w-full min-h-[44px] pl-9 pr-10 py-2 text-sm rounded-xl border border-slate-300 focus:ring-2 focus:ring-rose-600 focus:border-rose-600 outline-none"
              />
              {searchStudent && (
                <button
                  type="button"
                  onClick={clearSelected}
                  aria-label="Hapus pilihan"
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <XCircle className="w-4 h-4" />
                </button>
              )}
            </div>

            {dropdownOpen && (
              <div className="absolute z-20 mt-1.5 w-full bg-white rounded-xl shadow-lg border border-slate-200 max-h-60 overflow-y-auto divide-y divide-slate-100">
                {autocompleteMatches.length === 0 ? (
                  <div className="p-3.5 text-xs text-slate-500 text-center">
                    Siswa aktif tidak ditemukan
                  </div>
                ) : (
                  autocompleteMatches.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => handleSelectStudent(s)}
                      className="w-full min-h-[44px] text-left px-3.5 py-2.5 hover:bg-slate-50 transition-colors flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-900 truncate">{s.nama}</div>
                        <div className="text-[11px] font-mono tabular-nums text-slate-500">
                          NISN: {s.nisn || '-'} · JK: {s.jk}
                        </div>
                      </div>
                      <span className="text-xs font-semibold text-slate-700 shrink-0">
                        {s.rombel}
                      </span>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>

          {/* Preview Selected Student */}
          {selectedStudent && (
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-slate-900 text-sm truncate">
                  {selectedStudent.nama}
                </span>
                <span className="font-semibold text-blue-800 shrink-0">
                  {selectedStudent.rombel}
                </span>
              </div>
              <p className="text-slate-600 font-mono tabular-nums">
                NISN: {selectedStudent.nisn || '-'} · JK:{' '}
                {selectedStudent.jk === 'L' ? 'Laki-laki (L)' : 'Perempuan (P)'}
              </p>
              <p className="text-slate-600 font-mono tabular-nums">
                NIK: {selectedStudent.nik || '-'}
              </p>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Tanggal Keluar <span className="text-rose-600">*</span>
              </label>
              <input
                type="date"
                required
                value={tanggal}
                onChange={(e) => setTanggal(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 text-sm rounded-xl border border-slate-300 focus:ring-2 focus:ring-rose-600 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                No. Surat Pindah
              </label>
              <input
                type="text"
                maxLength={80}
                value={noSurat}
                onChange={(e) => setNoSurat(e.target.value)}
                placeholder="421.2/088/2026"
                className="w-full min-h-[44px] px-3 py-2 text-sm rounded-xl border border-slate-300 focus:ring-2 focus:ring-rose-600 outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Jenis Mutasi <span className="text-rose-600">*</span>
            </label>
            <select
              value={jenis}
              onChange={(e) => setJenis(e.target.value as JenisMutasiKeluar)}
              className="w-full min-h-[44px] px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white focus:ring-2 focus:ring-rose-600 outline-none"
            >
              <option value="Pindah Sekolah">Pindah Sekolah</option>
              <option value="Mengundurkan Diri">Mengundurkan Diri</option>
              <option value="Lulus">Lulus</option>
              <option value="Lainnya">Lainnya</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Sekolah Tujuan <span className="text-rose-600">*</span>
            </label>
            <input
              type="text"
              required
              maxLength={150}
              value={sekolahTujuan}
              onChange={(e) => setSekolahTujuan(e.target.value)}
              placeholder="Contoh: SDN SUKARAYA 02 / SMPN 1 CABANGBUNGIN"
              className="w-full min-h-[44px] px-3 py-2 text-sm rounded-xl border border-slate-300 focus:ring-2 focus:ring-rose-600 outline-none uppercase"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Alasan Keluar
            </label>
            <input
              type="text"
              maxLength={250}
              value={alasan}
              onChange={(e) => setAlasan(e.target.value)}
              placeholder="Pindah domisili mengikuti orang tua"
              className="w-full min-h-[44px] px-3 py-2 text-sm rounded-xl border border-slate-300 focus:ring-2 focus:ring-rose-600 outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-rose-700 hover:bg-rose-800 disabled:opacity-60 text-white font-semibold text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>{saving ? 'Memproses...' : 'Proses Mutasi Keluar'}</span>
          </button>
        </form>
      </div>

      {/* Register Mutasi Keluar */}
      <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="px-4 sm:px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-slate-900">Buku Register Mutasi Keluar</h3>
            <p className="text-xs text-slate-500">
              {mutasiKeluar.length} siswa tercatat mutasi keluar
            </p>
          </div>
          <div className="relative w-full sm:w-60">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={tableSearch}
              onChange={(e) => setTableSearch(e.target.value)}
              placeholder="Cari nama / sekolah tujuan..."
              className="w-full min-h-[40px] pl-9 pr-3 py-1.5 text-xs sm:text-sm rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-600 outline-none"
            />
          </div>
        </div>

        {filteredRegister.length === 0 ? (
          <div className="py-12 px-4 text-center text-slate-500 space-y-2">
            <UserCheck className="w-8 h-8 mx-auto text-slate-300" />
            <p className="text-sm font-medium text-slate-700">
              Belum ada siswa yang dimutasikan keluar
            </p>
            <p className="text-xs text-slate-500">
              Siswa yang dimutasikan keluar dapat dibatalkan kapan saja untuk mengembalikan status aktifnya.
            </p>
          </div>
        ) : (
          <>
            {/* Mobile List View */}
            <div className="md:hidden divide-y divide-slate-200">
              {filteredRegister.map((k) => (
                <div key={k.id} className="p-4 flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <p className="text-sm font-bold text-slate-900 truncate">{k.nama}</p>
                    <p className="text-xs text-slate-600">
                      {k.rombel} · {k.jenis} · {formatDateIndo(k.tanggal)}
                    </p>
                    <p className="text-xs text-slate-500 truncate">
                      Tujuan: {k.sekolahTujuan}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => cancelMutasiKeluar(k.id)}
                    className="min-h-[44px] px-3 py-2 rounded-xl text-xs font-semibold text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200 inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Batal</span>
                  </button>
                </div>
              ))}
            </div>

            {/* Desktop Table View */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-4">Tanggal / Surat</th>
                    <th className="py-3 px-4">Identitas Siswa</th>
                    <th className="py-3 px-3">Rombel Asal</th>
                    <th className="py-3 px-4">Jenis &amp; Tujuan</th>
                    <th className="py-3 px-3 text-center">Batalkan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {filteredRegister.map((k) => (
                    <tr key={k.id} className="hover:bg-slate-50">
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="font-semibold text-slate-800 tabular-nums">
                          {formatDateIndo(k.tanggal)}
                        </div>
                        <div className="text-[11px] text-slate-500">No: {k.noSurat}</div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-bold text-slate-900">
                          {k.nama} <span className="font-normal text-slate-500">({k.jk})</span>
                        </div>
                        <div className="text-[11px] font-mono tabular-nums text-slate-500">
                          NISN: {k.nisn || '-'}
                        </div>
                      </td>
                      <td className="py-3 px-3 font-semibold text-rose-700 whitespace-nowrap">
                        {k.rombel}
                      </td>
                      <td className="py-3 px-4">
                        <div className="text-[11px] font-semibold text-rose-700">{k.jenis}</div>
                        <div className="font-medium text-slate-800">{k.sekolahTujuan}</div>
                      </td>
                      <td className="py-3 px-3 text-center">
                        <button
                          type="button"
                          onClick={() => cancelMutasiKeluar(k.id)}
                          className="min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200 inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Batal</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
