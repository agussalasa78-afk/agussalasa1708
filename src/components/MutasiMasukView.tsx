import React, { useMemo, useState } from 'react';
import { FolderOpen, PlusCircle, Search, Trash2, UserPlus } from 'lucide-react';
import { useStudents } from '../context/StudentContext';
import { Gender } from '../types/student';
import { formatDateIndo } from '../utils/excelUtils';

export function MutasiMasukView() {
  const { mutasiMasuk, rombels, addMutasiMasuk, deleteMutasiMasuk } = useStudents();

  const today = new Date().toISOString().slice(0, 10);
  const [tanggal, setTanggal] = useState(today);
  const [noSurat, setNoSurat] = useState('');
  const [nama, setNama] = useState('');
  const [nisn, setNisn] = useState('');
  const [nik, setNik] = useState('');
  const [jk, setJk] = useState<Gender>('L');
  const [rombel, setRombel] = useState(rombels[0] || 'Kelas 1');
  const [tempatLahir, setTempatLahir] = useState('');
  const [tanggalLahir, setTanggalLahir] = useState('');
  const [sekolahAsal, setSekolahAsal] = useState('');
  const [alasan, setAlasan] = useState('');
  const [saving, setSaving] = useState(false);

  const [searchTerm, setSearchTerm] = useState('');

  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return mutasiMasuk;
    return mutasiMasuk.filter(
      (m) =>
        m.nama.toLowerCase().includes(q) ||
        m.sekolahAsal.toLowerCase().includes(q) ||
        m.rombel.toLowerCase().includes(q)
    );
  }, [mutasiMasuk, searchTerm]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nama.trim() || !sekolahAsal.trim()) return;
    setSaving(true);
    try {
      await addMutasiMasuk({
        tanggal,
        noSurat,
        nama,
        nisn,
        nik,
        jk,
        rombel: rombel || rombels[0] || 'Kelas 1',
        tempatLahir,
        tanggalLahir,
        sekolahAsal,
        alasan,
      });
      setTanggal(today);
      setNoSurat('');
      setNama('');
      setNisn('');
      setNik('');
      setTempatLahir('');
      setTanggalLahir('');
      setSekolahAsal('');
      setAlasan('');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Form Mutasi Masuk */}
      <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 sm:p-6">
        <div className="flex items-center gap-3 pb-4 mb-5 border-b border-slate-100">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
            <UserPlus className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">Catat Mutasi Masuk</h2>
            <p className="text-xs text-slate-500">
              Siswa pindahan baru otomatis terhitung di rombel tujuan
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Tanggal Masuk <span className="text-rose-600">*</span>
              </label>
              <input
                type="date"
                required
                value={tanggal}
                onChange={(e) => setTanggal(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 text-sm rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-600 focus:border-blue-600 outline-none"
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
                placeholder="421.2/045/2026"
                className="w-full min-h-[44px] px-3 py-2 text-sm rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-600 focus:border-blue-600 outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Nama Lengkap Siswa <span className="text-rose-600">*</span>
            </label>
            <input
              type="text"
              required
              maxLength={150}
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              placeholder="Nama sesuai akta atau ijazah"
              className="w-full min-h-[44px] px-3 py-2 text-sm rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-600 focus:border-blue-600 outline-none uppercase"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">NISN</label>
              <input
                type="text"
                maxLength={20}
                value={nisn}
                onChange={(e) => setNisn(e.target.value)}
                placeholder="10 digit NISN"
                className="w-full min-h-[44px] px-3 py-2 text-sm font-mono rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-600 focus:border-blue-600 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">NIK</label>
              <input
                type="text"
                maxLength={25}
                value={nik}
                onChange={(e) => setNik(e.target.value)}
                placeholder="16 digit NIK"
                className="w-full min-h-[44px] px-3 py-2 text-sm font-mono rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-600 focus:border-blue-600 outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Jenis Kelamin <span className="text-rose-600">*</span>
              </label>
              <select
                value={jk}
                onChange={(e) => setJk(e.target.value as Gender)}
                className="w-full min-h-[44px] px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white focus:ring-2 focus:ring-blue-600 outline-none"
              >
                <option value="L">Laki-laki (L)</option>
                <option value="P">Perempuan (P)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Rombel Tujuan <span className="text-rose-600">*</span>
              </label>
              <select
                value={rombel}
                onChange={(e) => setRombel(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white focus:ring-2 focus:ring-blue-600 outline-none"
              >
                {rombels.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Tempat Lahir
              </label>
              <input
                type="text"
                maxLength={80}
                value={tempatLahir}
                onChange={(e) => setTempatLahir(e.target.value)}
                placeholder="BEKASI"
                className="w-full min-h-[44px] px-3 py-2 text-sm rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-600 outline-none uppercase"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Tanggal Lahir
              </label>
              <input
                type="date"
                value={tanggalLahir}
                onChange={(e) => setTanggalLahir(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 text-sm rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-600 outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Sekolah Asal <span className="text-rose-600">*</span>
            </label>
            <input
              type="text"
              required
              maxLength={150}
              value={sekolahAsal}
              onChange={(e) => setSekolahAsal(e.target.value)}
              placeholder="Contoh: SDN SINDANGSARI 01"
              className="w-full min-h-[44px] px-3 py-2 text-sm rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-600 outline-none uppercase"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Alasan Pindah / Keterangan
            </label>
            <input
              type="text"
              maxLength={250}
              value={alasan}
              onChange={(e) => setAlasan(e.target.value)}
              placeholder="Mengikuti kepindahan domisili orang tua"
              className="w-full min-h-[44px] px-3 py-2 text-sm rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-600 outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white font-semibold text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" />
            <span>{saving ? 'Menyimpan...' : 'Simpan Mutasi Masuk'}</span>
          </button>
        </form>
      </div>

      {/* Register Mutasi Masuk */}
      <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="px-4 sm:px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-slate-900">Buku Register Mutasi Masuk</h3>
            <p className="text-xs text-slate-500">
              {mutasiMasuk.length} siswa pindahan tercatat
            </p>
          </div>
          <div className="relative w-full sm:w-60">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Cari nama / sekolah asal..."
              className="w-full min-h-[40px] pl-9 pr-3 py-1.5 text-xs sm:text-sm rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-600 outline-none"
            />
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="py-12 px-4 text-center text-slate-500 space-y-2">
            <FolderOpen className="w-8 h-8 mx-auto text-slate-300" />
            <p className="text-sm font-medium text-slate-700">
              Belum ada data mutasi siswa masuk
            </p>
            <p className="text-xs text-slate-500">
              Gunakan formulir di samping untuk mencatat siswa pindahan baru.
            </p>
          </div>
        ) : (
          <>
            {/* Mobile List View */}
            <div className="md:hidden divide-y divide-slate-200">
              {filtered.map((m) => (
                <div key={m.id} className="p-4 flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <p className="text-sm font-bold text-slate-900 truncate">{m.nama}</p>
                    <p className="text-xs text-slate-600">
                      {m.rombel} · JK: {m.jk} · {formatDateIndo(m.tanggal)}
                    </p>
                    <p className="text-xs text-slate-500 truncate">
                      Asal: {m.sekolahAsal} · Surat: {m.noSurat}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteMutasiMasuk(m.id)}
                    aria-label={`Hapus ${m.nama}`}
                    className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-rose-600 hover:bg-rose-50 transition-colors shrink-0 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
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
                    <th className="py-3 px-3 text-center">JK</th>
                    <th className="py-3 px-3">Rombel</th>
                    <th className="py-3 px-4">Sekolah Asal</th>
                    <th className="py-3 px-3 text-center">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {filtered.map((m) => (
                    <tr key={m.id} className="hover:bg-slate-50">
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="font-semibold text-slate-800 tabular-nums">
                          {formatDateIndo(m.tanggal)}
                        </div>
                        <div className="text-[11px] text-slate-500">No: {m.noSurat}</div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-bold text-slate-900">{m.nama}</div>
                        <div className="text-[11px] font-mono tabular-nums text-slate-500">
                          NISN: {m.nisn || '-'} · NIK: {m.nik || '-'}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-center font-bold text-slate-700">{m.jk}</td>
                      <td className="py-3 px-3 font-semibold text-emerald-700 whitespace-nowrap">
                        {m.rombel}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-medium text-slate-800">{m.sekolahAsal}</div>
                        <div className="text-[11px] text-slate-500">{m.alasan}</div>
                      </td>
                      <td className="py-3 px-3 text-center">
                        <button
                          type="button"
                          onClick={() => deleteMutasiMasuk(m.id)}
                          title="Hapus Data"
                          className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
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
