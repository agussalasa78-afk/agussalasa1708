import { useState } from 'react';
import { RombelStat } from '../types/student';

interface RombelBarChartProps {
  stats: RombelStat[];
  capacityLimit: number;
}

export function RombelBarChart({ stats, capacityLimit }: RombelBarChartProps) {
  const [activeRombel, setActiveRombel] = useState<string | null>(null);

  if (stats.length === 0) {
    return (
      <div className="py-10 text-center text-sm text-slate-500">
        Belum ada data rombongan belajar untuk ditampilkan.
      </div>
    );
  }

  const maxGenderVal = Math.max(
    10,
    ...stats.map((s) => Math.max(s.akhirL, s.akhirP, Math.ceil(capacityLimit / 2)))
  );
  const yCeiling = Math.ceil(maxGenderVal / 5) * 5 + 5;
  const ticks = [0, Math.round(yCeiling * 0.25), Math.round(yCeiling * 0.5), Math.round(yCeiling * 0.75), yCeiling];

  const selectedStat = stats.find((s) => s.rombel === activeRombel) || null;

  return (
    <div className="space-y-4">
      {/* Legend + Active Selection Readout */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 text-slate-700 font-medium">
            <span className="w-3 h-3 rounded-xs bg-blue-700 inline-block" />
            <span>Laki-laki (L)</span>
          </div>
          <div className="flex items-center gap-2 text-slate-700 font-medium">
            <span className="w-3 h-3 rounded-xs bg-rose-500 inline-block" />
            <span>Perempuan (P)</span>
          </div>
        </div>

        <div className="text-slate-600 tabular-nums">
          {selectedStat ? (
            <span>
              <strong className="text-slate-900">{selectedStat.rombel}</strong> · L: {selectedStat.akhirL} · P: {selectedStat.akhirP} · Total: <strong className="text-slate-900">{selectedStat.akhirTotal}</strong> siswa
            </span>
          ) : (
            <span>Standar kapasitas rombel: maks. {capacityLimit} siswa/kelas</span>
          )}
        </div>
      </div>

      {/* Responsive Bar Chart */}
      <div className="overflow-x-auto pb-2">
        <div className="min-w-[460px] pt-2">
          <div className="relative h-60 flex items-end gap-2 sm:gap-4 pl-8 pr-2 pb-7 border-b border-slate-200">
            {/* Horizontal Y-Axis Gridlines */}
            <div className="absolute inset-0 left-8 bottom-7 pointer-events-none">
              {ticks.map((tick) => {
                const bottomPct = (tick / yCeiling) * 100;
                return (
                  <div
                    key={tick}
                    style={{ bottom: `${bottomPct}%` }}
                    className="absolute left-0 right-0 border-t border-slate-100 flex items-center"
                  >
                    <span className=" -ml-8 w-6 text-right text-[11px] font-mono tabular-nums text-slate-400">
                      {tick}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Rombel Columns */}
            {stats.map((row) => {
              const heightL = Math.max(2, (row.akhirL / yCeiling) * 100);
              const heightP = Math.max(2, (row.akhirP / yCeiling) * 100);
              const isSelected = activeRombel === row.rombel;
              const isOver = row.akhirTotal > capacityLimit;

              return (
                <button
                  key={row.rombel}
                  type="button"
                  onClick={() => setActiveRombel(isSelected ? null : row.rombel)}
                  onMouseEnter={() => setActiveRombel(row.rombel)}
                  onMouseLeave={() => setActiveRombel(null)}
                  className={`relative z-10 flex-1 h-full flex flex-col justify-end items-center group cursor-pointer focus:outline-none rounded-lg px-1 transition-colors ${
                    isSelected ? 'bg-slate-100/80' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="w-full max-w-[54px] h-full flex items-end justify-center gap-1.5 pb-1">
                    <div className="flex-1 flex flex-col items-center justify-end h-full">
                      <span className="text-[10px] font-mono tabular-nums text-slate-500 mb-1">
                        {row.akhirL}
                      </span>
                      <div
                        style={{ height: `${heightL}%` }}
                        className="w-full rounded-t-md bg-blue-700 transition-all duration-200"
                      />
                    </div>
                    <div className="flex-1 flex flex-col items-center justify-end h-full">
                      <span className="text-[10px] font-mono tabular-nums text-slate-500 mb-1">
                        {row.akhirP}
                      </span>
                      <div
                        style={{ height: `${heightP}%` }}
                        className="w-full rounded-t-md bg-rose-500 transition-all duration-200"
                      />
                    </div>
                  </div>

                  {/* X-Axis Rombel Label */}
                  <div className="absolute -bottom-6 left-0 right-0 text-center">
                    <span
                      className={`text-[11px] font-semibold truncate block ${
                        isOver ? 'text-amber-700' : 'text-slate-700'
                      }`}
                    >
                      {row.rombel}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
