import { useMemo, useState } from 'react';
import { Pencil, Plus, Search, Trash2, Users } from 'lucide-react';
import { useStudents } from '../context/StudentContext';
import { StudentRecord } from '../types/student';
import { formatDateIndo } from '../utils/excelUtils';

interface MasterSiswaViewProps {
  onAddStudent: () => void;
  onEditStudent: (student: StudentRecord) => void;
}

export function MasterSiswaView({ onAddStudent, onEditStudent }: MasterSiswaViewProps) {
  const { students, mutasiMasuk, mutasiKeluar, rombels, deleteSingleStudent } = useStudents();

  const [rombelFilter, setRombelFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'Aktif' | 'Keluar'>('ALL');
  const [keyword, setKeyword] = useState('');

  const keluarIds = useMemo(
    () => new Set(mutasiKeluar.map((k) => k.studentId)),
    [mutasiKeluar]
  );

  const combined = useMemo(() => {
    const masterList = students.map((s) => ({
      id: s.id,
      nama: s.nama,
      rombel: s.rombel,
      jk: s.jk,
      nisn: s.nisn,
      nik: s.nik,
      tempatLahir: s.tempatLahir,
      tanggalLahir: s.tanggalLahir,
      sumber: 'Dapodik' as const,
      status: keluarIds.has(s.id) ? ('Keluar' as const) : ('Aktif' as const),
      rawStudent: s,
    }));

    const masukList = mutasiMasuk.map((m) => ({
      id: m.id,
      nama: m.nama,
      rombel: m.rombel,
      jk: m.jk,
      nisn: m.nisn,
      nik: m.nik,
      tempatLahir: m.tempatLahir,
      tanggalLahir: m.tanggalLahir,
      sumber: 'Mutasi Masuk' as const,
      status: keluarIds.has(m.id) ? ('Keluar' as const) : ('Aktif' as const),
      rawStudent: null,
    }));

    return [...masterList, ...masukList];
  }, [students, mutasiMasuk, keluarIds]);

  const filtered = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    return combined.filter((s) => {
      if (rombelFilter !== 'ALL' && s.rombel !== rombelFilter) return false;
      if (statusFilter !== 'ALL' && s.status !== statusFilter) return false;
      if (q) {
        const matchNama = s.nama.toLowerCase().includes(q);
        const matchNisn = (s.nisn || '').toLowerCase().includes(q);
        const matchNik = (s.nik || '').toLowerCase().includes(q);
        if (!matchNama && !matchNisn && !matchNik) return false;
      }
      return true;
    });
  }, [combined, rombelFilter, statusFilter, keyword]);

  return (
    <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
      {/* Toolbar & Filters */}
      <div className="px-4 sm:px-6 py-4 border-b border-slate-200 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900">
              Database Master Peserta Didik
            </h2>
            <p className="text-xs text-slate-500">
              Seluruh data siswa dari template Dapodik/Excel dan mutasi masuk
            </p>
          </div>
          <button
            type="button"
            onClick={onAddStudent}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Siswa</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
          <div className="sm:col-span-6 relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="Cari Nama, NISN, atau NIK..."
              className="w-full min-h-[44px] pl-9 pr-3 py-2 text-xs sm:text-sm rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-600 outline-none"
            />
          </div>
          <div className="sm:col-span-3">
            <select
              value={rombelFilter}
              onChange={(e) => setRombelFilter(e.target.value)}
              aria-label="Filter Rombel"
              className="w-full min-h-[44px] px-3 py-2 text-xs sm:text-sm font-medium rounded-xl border border-slate-300 bg-white focus:ring-2 focus:ring-blue-600 outline-none"
            >
              <option value="ALL">Semua Rombel</option>
              {rombels.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-3">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'ALL' | 'Aktif' | 'Keluar')}
              aria-label="Filter Status"
              className="w-full min-h-[44px] px-3 py-2 text-xs sm:text-sm font-medium rounded-xl border border-slate-300 bg-white focus:ring-2 focus:ring-blue-600 outline-none"
            >
              <option value="ALL">Semua Status</option>
              <option value="Aktif">Status: Aktif</option>
              <option value="Keluar">Status: Mutasi Keluar</option>
            </select>
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="py-14 px-4 text-center text-slate-500 space-y-2">
          <Users className="w-8 h-8 mx-auto text-slate-300" />
          <p className="text-sm font-medium text-slate-700">
            Tidak ada data siswa yang cocok dengan filter
          </p>
        </div>
      ) : (
        <>
          {/* Mobile Card List View (< md) */}
          <div className="md:hidden divide-y divide-slate-200">
            {filtered.map((s) => {
              const ttl =
                [s.tempatLahir, formatDateIndo(s.tanggalLahir)]
                  .filter((v) => v && v !== '-')
                  .join(', ') || '-';
              return (
                <div
                  key={`${s.sumber}-${s.id}`}
                  className={`p-4 space-y-2 ${s.status === 'Keluar' ? 'bg-rose-50/40 opacity-80' : ''}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900 truncate">{s.nama}</p>
                      <p className="text-xs text-slate-600 mt-0.5">
                        {s.rombel} · JK: {s.jk} ·{' '}
                        <span
                          className={
                            s.status === 'Aktif'
                              ? 'font-semibold text-emerald-700'
                              : 'font-semibold text-rose-700'
                          }
                        >
                          {s.status === 'Aktif' ? 'Aktif' : 'Mutasi Keluar'}
                        </span>
                      </p>
                    </div>
                    {s.rawStudent && (
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => onEditStudent(s.rawStudent!)}
                          aria-label={`Edit ${s.nama}`}
                          className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 cursor-pointer"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        {s.status === 'Aktif' && (
                          <button
                            type="button"
                            onClick={() => deleteSingleStudent(s.id)}
                            aria-label={`Hapus ${s.nama}`}
                            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-rose-600 hover:bg-rose-50 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                  <div className="text-xs text-slate-500 font-mono tabular-nums space-y-0.5">
                    <p>NISN: {s.nisn || '-'} · NIK: {s.nik || '-'}</p>
                    <p className="font-sans">TTL: {ttl} · Sumber: {s.sumber}</p>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop Table View (>= md) */}
          <div className="hidden md:block overflow-x-auto max-h-[65vh]">
            <table className="w-full text-xs text-left relative">
              <thead className="bg-slate-900 text-white font-semibold sticky top-0 z-10">
                <tr>
                  <th className="py-3 px-4 w-12">No</th>
                  <th className="py-3 px-4">Nama Peserta Didik</th>
                  <th className="py-3 px-3">Rombel</th>
                  <th className="py-3 px-3 text-center">JK</th>
                  <th className="py-3 px-3">NISN</th>
                  <th className="py-3 px-3">NIK</th>
                  <th className="py-3 px-4">Tempat, Tgl Lahir</th>
                  <th className="py-3 px-3">Sumber</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-3 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filtered.map((s, idx) => {
                  const ttl =
                    [s.tempatLahir, formatDateIndo(s.tanggalLahir)]
                      .filter((v) => v && v !== '-')
                      .join(', ') || '-';
                  return (
                    <tr
                      key={`${s.sumber}-${s.id}`}
                      className={`hover:bg-slate-50 ${
                        s.status === 'Keluar' ? 'bg-rose-50/30 opacity-75' : ''
                      }`}
                    >
                      <td className="py-2.5 px-4 text-slate-500 tabular-nums">{idx + 1}</td>
                      <td className="py-2.5 px-4 font-bold text-slate-900">{s.nama}</td>
                      <td className="py-2.5 px-3 font-semibold text-blue-900 whitespace-nowrap">
                        {s.rombel}
                      </td>
                      <td className="py-2.5 px-3 text-center font-bold text-slate-700">{s.jk}</td>
                      <td className="py-2.5 px-3 font-mono tabular-nums text-slate-700">
                        {s.nisn || '-'}
                      </td>
                      <td className="py-2.5 px-3 font-mono tabular-nums text-slate-600">
                        {s.nik || '-'}
                      </td>
                      <td className="py-2.5 px-4 text-slate-600">{ttl}</td>
                      <td className="py-2.5 px-3 text-slate-600 whitespace-nowrap">{s.sumber}</td>
                      <td className="py-2.5 px-4 whitespace-nowrap">
                        <span
                          className={`font-semibold ${
                            s.status === 'Aktif' ? 'text-emerald-700' : 'text-rose-700'
                          }`}
                        >
                          {s.status === 'Aktif' ? 'Aktif' : 'Mutasi Keluar'}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-center whitespace-nowrap">
                        {s.rawStudent ? (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onEditStudent(s.rawStudent!)}
                              title="Edit Data Siswa"
                              className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            {s.status === 'Aktif' && (
                              <button
                                type="button"
                                onClick={() => deleteSingleStudent(s.id)}
                                title="Hapus Data Siswa"
                                className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-rose-600 hover:bg-rose-50 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-400">-</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      <div className="px-4 sm:px-6 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs text-slate-600 tabular-nums">
        <span>
          Menampilkan {filtered.length} dari {combined.length} total catatan peserta didik
        </span>
      </div>
    </div>
  );
}
