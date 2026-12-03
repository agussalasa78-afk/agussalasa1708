import { AlertTriangle, Check, FileSpreadsheet, Printer, SlidersHorizontal } from 'lucide-react';
import { useStudents } from '../context/StudentContext';
import { exportWorkbookToExcel } from '../utils/excelUtils';
import { RombelBarChart } from './RombelBarChart';

interface RekapViewProps {
  onOpenSettings: () => void;
}

export function RekapView({ onOpenSettings }: RekapViewProps) {
  const { workspace, students, mutasiMasuk, mutasiKeluar, rombelStats, showToast } =
    useStudents();

  const capacityLimit = workspace?.rombelCapacityLimit || 32;

  const totals = rombelStats.reduce(
    (acc, row) => ({
      awalL: acc.awalL + row.awalL,
      awalP: acc.awalP + row.awalP,
      awalTotal: acc.awalTotal + row.awalTotal,
      masukL: acc.masukL + row.masukL,
      masukP: acc.masukP + row.masukP,
      masukTotal: acc.masukTotal + row.masukTotal,
      keluarL: acc.keluarL + row.keluarL,
      keluarP: acc.keluarP + row.keluarP,
      keluarTotal: acc.keluarTotal + row.keluarTotal,
      akhirL: acc.akhirL + row.akhirL,
      akhirP: acc.akhirP + row.akhirP,
      akhirTotal: acc.akhirTotal + row.akhirTotal,
    }),
    {
      awalL: 0,
      awalP: 0,
      awalTotal: 0,
      masukL: 0,
      masukP: 0,
      masukTotal: 0,
      keluarL: 0,
      keluarP: 0,
      keluarTotal: 0,
      akhirL: 0,
      akhirP: 0,
      akhirTotal: 0,
    }
  );

  const handleExport = () => {
    try {
      exportWorkbookToExcel(workspace, students, mutasiMasuk, mutasiKeluar, rombelStats);
      showToast('File Excel (.xlsx) dengan 4 sheet berhasil diunduh.', 'success');
    } catch {
      showToast('Gagal mengekspor data ke Excel.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      {/* Workspace Context Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 no-print">
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight truncate">
            {workspace?.schoolName || 'SD NEGERI SINDANGSARI 04'}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5 truncate">
            {workspace?.district || 'Kec. Cabangbungin, Kab. Bekasi'} · Sumber:{' '}
            {workspace?.lastSyncSource || 'Template Dapodik'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleExport}
            className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-emerald-700 hover:bg-emerald-800 text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Export Excel</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="min-h-[44px] inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span className="hidden sm:inline">Cetak</span>
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            title="Pengaturan Sekolah"
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 transition-colors cursor-pointer"
          >
            <SlidersHorizontal className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 4 KPI Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200">
          <p className="text-xs font-medium text-slate-500">Siswa Awal (Dapodik)</p>
          <p className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1 tabular-nums">
            {totals.awalTotal}
          </p>
          <p className="text-xs text-slate-600 mt-2 tabular-nums">
            L: <strong className="text-slate-900">{totals.awalL}</strong> · P:{' '}
            <strong className="text-slate-900">{totals.awalP}</strong>
          </p>
        </div>

        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200">
          <p className="text-xs font-medium text-emerald-700">Mutasi Masuk (+)</p>
          <p className="text-2xl sm:text-3xl font-extrabold text-emerald-700 mt-1 tabular-nums">
            {totals.masukTotal}
          </p>
          <p className="text-xs text-slate-600 mt-2 tabular-nums">
            L: <strong className="text-slate-900">{totals.masukL}</strong> · P:{' '}
            <strong className="text-slate-900">{totals.masukP}</strong>
          </p>
        </div>

        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200">
          <p className="text-xs font-medium text-rose-700">Mutasi Keluar (-)</p>
          <p className="text-2xl sm:text-3xl font-extrabold text-rose-700 mt-1 tabular-nums">
            {totals.keluarTotal}
          </p>
          <p className="text-xs text-slate-600 mt-2 tabular-nums">
            L: <strong className="text-slate-900">{totals.keluarL}</strong> · P:{' '}
            <strong className="text-slate-900">{totals.keluarP}</strong>
          </p>
        </div>

        <div className="bg-slate-900 rounded-2xl p-4 sm:p-5 text-white">
          <p className="text-xs font-medium text-slate-300">Total Siswa Akhir</p>
          <p className="text-2xl sm:text-3xl font-extrabold text-white mt-1 tabular-nums">
            {totals.akhirTotal}
          </p>
          <p className="text-xs text-slate-300 mt-2 tabular-nums">
            L: <strong className="text-white">{totals.akhirL}</strong> · P:{' '}
            <strong className="text-white">{totals.akhirP}</strong>
          </p>
        </div>
      </div>

      {/* Rekapitulasi per Rombel Section */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="px-4 sm:px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Rekapitulasi Siswa per Rombel
            </h2>
            <p className="text-xs text-slate-500">
              Perhitungan otomatis dari master data dan catatan mutasi · {rombelStats.length} Rombel
            </p>
          </div>
        </div>

        {/* Mobile Card View (< md) */}
        <div className="md:hidden divide-y divide-slate-200">
          {rombelStats.map((row) => {
            const isOver = row.akhirTotal > capacityLimit;
            return (
              <div key={row.rombel} className="p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="font-bold text-slate-900 text-sm">{row.rombel}</div>
                  <div
                    className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                      isOver ? 'text-amber-700' : 'text-emerald-700'
                    }`}
                  >
                    {isOver ? (
                      <>
                        <AlertTriangle className="w-3.5 h-3.5" />
                        <span>
                          Padat ({row.akhirTotal}/{capacityLimit})
                        </span>
                      </>
                    ) : (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Ideal ({row.akhirTotal}/{capacityLimit})</span>
                      </>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-4 gap-2 text-center bg-slate-50 rounded-xl p-2.5 text-xs tabular-nums">
                  <div>
                    <div className="text-[11px] text-slate-500">Awal</div>
                    <div className="font-bold text-slate-900">{row.awalTotal}</div>
                    <div className="text-[10px] text-slate-500">
                      {row.awalL}L · {row.awalP}P
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-emerald-700">Masuk</div>
                    <div className="font-bold text-emerald-700">
                      {row.masukTotal > 0 ? `+${row.masukTotal}` : '0'}
                    </div>
                    <div className="text-[10px] text-slate-500">
                      {row.masukL}L · {row.masukP}P
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-rose-700">Keluar</div>
                    <div className="font-bold text-rose-700">
                      {row.keluarTotal > 0 ? `-${row.keluarTotal}` : '0'}
                    </div>
                    <div className="text-[10px] text-slate-500">
                      {row.keluarL}L · {row.keluarP}P
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-blue-800 font-semibold">Akhir</div>
                    <div className="font-extrabold text-blue-900">{row.akhirTotal}</div>
                    <div className="text-[10px] text-slate-600">
                      {row.akhirL}L · {row.akhirP}P
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Desktop Table View (>= md) */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-xs sm:text-sm text-left border-collapse tabular-nums">
            <thead>
              <tr className="bg-slate-900 text-white text-center font-semibold">
                <th rowSpan={2} className="py-3 px-3 border-r border-slate-700 w-12">
                  No
                </th>
                <th rowSpan={2} className="py-3 px-4 border-r border-slate-700 text-left">
                  Nama Rombel
                </th>
                <th colSpan={3} className="py-2 px-3 border-r border-slate-700 bg-slate-800">
                  Siswa Awal
                </th>
                <th colSpan={3} className="py-2 px-3 border-r border-slate-700 bg-emerald-950">
                  Mutasi Masuk (+)
                </th>
                <th colSpan={3} className="py-2 px-3 border-r border-slate-700 bg-rose-950">
                  Mutasi Keluar (-)
                </th>
                <th colSpan={3} className="py-2 px-3 border-r border-slate-700 bg-blue-950">
                  Jumlah Akhir
                </th>
                <th rowSpan={2} className="py-3 px-3">
                  Kapasitas
                </th>
              </tr>
              <tr className="bg-slate-800 text-slate-200 text-center text-xs font-semibold">
                <th className="py-2 px-2 border-r border-slate-700">L</th>
                <th className="py-2 px-2 border-r border-slate-700">P</th>
                <th className="py-2 px-2 border-r border-slate-700">Jml</th>
                <th className="py-2 px-2 border-r border-slate-700">L</th>
                <th className="py-2 px-2 border-r border-slate-700">P</th>
                <th className="py-2 px-2 border-r border-slate-700">Jml</th>
                <th className="py-2 px-2 border-r border-slate-700">L</th>
                <th className="py-2 px-2 border-r border-slate-700">P</th>
                <th className="py-2 px-2 border-r border-slate-700">Jml</th>
                <th className="py-2 px-2 border-r border-slate-700">L</th>
                <th className="py-2 px-2 border-r border-slate-700">P</th>
                <th className="py-2 px-2 border-r border-slate-700">Jml</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {rombelStats.map((row, idx) => {
                const isOver = row.akhirTotal > capacityLimit;
                return (
                  <tr key={row.rombel} className="hover:bg-slate-50 transition-colors text-center">
                    <td className="py-3 px-3 border-r border-slate-200 text-slate-500">
                      {idx + 1}
                    </td>
                    <td className="py-3 px-4 border-r border-slate-200 text-left font-bold text-slate-900">
                      {row.rombel}
                    </td>
                    <td className="py-3 px-2 border-r border-slate-200 text-slate-600">
                      {row.awalL}
                    </td>
                    <td className="py-3 px-2 border-r border-slate-200 text-slate-600">
                      {row.awalP}
                    </td>
                    <td className="py-3 px-2 border-r border-slate-200 font-semibold bg-slate-50 text-slate-900">
                      {row.awalTotal}
                    </td>
                    <td className="py-3 px-2 border-r border-slate-200 text-emerald-700">
                      {row.masukL > 0 ? `+${row.masukL}` : '0'}
                    </td>
                    <td className="py-3 px-2 border-r border-slate-200 text-emerald-700">
                      {row.masukP > 0 ? `+${row.masukP}` : '0'}
                    </td>
                    <td className="py-3 px-2 border-r border-slate-200 font-semibold bg-emerald-50/50 text-emerald-800">
                      {row.masukTotal > 0 ? `+${row.masukTotal}` : '0'}
                    </td>
                    <td className="py-3 px-2 border-r border-slate-200 text-rose-700">
                      {row.keluarL > 0 ? `-${row.keluarL}` : '0'}
                    </td>
                    <td className="py-3 px-2 border-r border-slate-200 text-rose-700">
                      {row.keluarP > 0 ? `-${row.keluarP}` : '0'}
                    </td>
                    <td className="py-3 px-2 border-r border-slate-200 font-semibold bg-rose-50/50 text-rose-800">
                      {row.keluarTotal > 0 ? `-${row.keluarTotal}` : '0'}
                    </td>
                    <td className="py-3 px-2 border-r border-slate-200 font-semibold text-slate-800">
                      {row.akhirL}
                    </td>
                    <td className="py-3 px-2 border-r border-slate-200 font-semibold text-slate-800">
                      {row.akhirP}
                    </td>
                    <td className="py-3 px-2 border-r border-slate-200 font-extrabold bg-blue-50/70 text-blue-950">
                      {row.akhirTotal}
                    </td>
                    <td className="py-3 px-3 text-xs font-semibold whitespace-nowrap">
                      {isOver ? (
                        <span className="inline-flex items-center gap-1 text-amber-700">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          <span>
                            Padat ({row.akhirTotal}/{capacityLimit})
                          </span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-emerald-700">
                          <Check className="w-3.5 h-3.5" />
                          <span>Ideal</span>
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot className="bg-slate-100 font-bold text-slate-900 border-t-2 border-slate-300 tabular-nums">
              <tr className="text-center">
                <td colSpan={2} className="py-3.5 px-4 border-r border-slate-300 text-left text-xs uppercase tracking-wide">
                  Total Keseluruhan
                </td>
                <td className="py-3.5 px-2 border-r border-slate-300">{totals.awalL}</td>
                <td className="py-3.5 px-2 border-r border-slate-300">{totals.awalP}</td>
                <td className="py-3.5 px-2 border-r border-slate-300 bg-slate-200/70">{totals.awalTotal}</td>
                <td className="py-3.5 px-2 border-r border-slate-300 text-emerald-700">{totals.masukL}</td>
                <td className="py-3.5 px-2 border-r border-slate-300 text-emerald-700">{totals.masukP}</td>
                <td className="py-3.5 px-2 border-r border-slate-300 bg-emerald-100 text-emerald-950">{totals.masukTotal}</td>
                <td className="py-3.5 px-2 border-r border-slate-300 text-rose-700">{totals.keluarL}</td>
                <td className="py-3.5 px-2 border-r border-slate-300 text-rose-700">{totals.keluarP}</td>
                <td className="py-3.5 px-2 border-r border-slate-300 bg-rose-100 text-rose-950">{totals.keluarTotal}</td>
                <td className="py-3.5 px-2 border-r border-slate-300">{totals.akhirL}</td>
                <td className="py-3.5 px-2 border-r border-slate-300">{totals.akhirP}</td>
                <td className="py-3.5 px-2 border-r border-slate-300 bg-blue-100 text-blue-950">{totals.akhirTotal}</td>
                <td className="py-3.5 px-3 text-xs text-slate-600">{rombelStats.length} Rombel</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* Distribusi Grafik */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 no-print">
        <div className="mb-4">
          <h3 className="text-base font-bold text-slate-900">
            Grafik Distribusi Siswa Akhir per Rombel
          </h3>
          <p className="text-xs text-slate-500">
            Perbandingan Laki-laki (L) dan Perempuan (P) setelah perhitungan mutasi
          </p>
        </div>
        <RombelBarChart stats={rombelStats} capacityLimit={capacityLimit} />
      </div>
    </div>
  );
}
