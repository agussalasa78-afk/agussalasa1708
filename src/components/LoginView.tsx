import { FileSpreadsheet, Lock, School, ShieldCheck, Smartphone } from 'lucide-react';
import { useStudents } from '../context/StudentContext';

export function LoginView() {
  const { loginWithGoogle, authBusy, connectionOk } = useStudents();

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between">
      <main className="flex-1 flex items-center justify-center px-4 py-10 sm:px-6 lg:px-8">
        <div className="max-w-5xl w-full grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Left Narrative Column */}
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2.5 text-xs font-semibold text-blue-700 tracking-wide">
              <School className="w-4 h-4" />
              <span>Sistem Administrasi Peserta Didik</span>
            </div>

            <div className="space-y-3">
              <h1
                className="text-3xl sm:text-4xl lg:text-[2.65rem] font-extrabold text-slate-900 tracking-tight leading-[1.15]"
                style={{ textWrap: 'balance' }}
              >
                Kelola Data Siswa, Mutasi, dan Rekap Rombel dari Mana Saja
              </h1>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-xl">
                Impor template Daftar PD Dapodik atau file Excel Anda, catat mutasi masuk dan keluar secara real-time, serta pantau kapasitas rombongan belajar langsung dari komputer maupun handphone.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-slate-200">
              <div className="space-y-1.5 pt-3">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <FileSpreadsheet className="w-4 h-4 text-blue-700 shrink-0" />
                  <span>Impor &amp; Ekspor Excel</span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Mendukung file <span className="font-mono">.xlsx</span> Dapodik dan unduhan laporan 4 sheet.
                </p>
              </div>

              <div className="space-y-1.5 pt-3">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <Smartphone className="w-4 h-4 text-blue-700 shrink-0" />
                  <span>Responsif di HP</span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Navigasi bawah ergonomis dan kartu ringkas untuk layar ponsel.
                </p>
              </div>

              <div className="space-y-1.5 pt-3">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <ShieldCheck className="w-4 h-4 text-blue-700 shrink-0" />
                  <span>Privasi Terjaga</span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Setiap akun memiliki ruang data terisolasi dengan aturan keamanan ketat.
                </p>
              </div>
            </div>
          </div>

          {/* Right Auth Card */}
          <div className="lg:col-span-5">
            <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 space-y-6">
              <div className="space-y-2">
                <div className="w-11 h-11 rounded-xl bg-slate-900 text-white flex items-center justify-center">
                  <Lock className="w-5 h-5" />
                </div>
                <h2 className="text-xl font-bold text-slate-900 pt-1">Masuk ke Ruang Kerja</h2>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  Gunakan akun Google sekolah atau pribadi Anda untuk mengakses dan menyimpan data siswa secara aman.
                </p>
              </div>

              {!connectionOk && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                  Koneksi ke server database belum terdeteksi. Pastikan jaringan internet Anda aktif.
                </div>
              )}

              <button
                type="button"
                disabled={authBusy}
                onClick={loginWithGoogle}
                className="w-full min-h-[48px] px-4 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white font-semibold text-sm flex items-center justify-center gap-3 transition-colors cursor-pointer"
              >
                <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#EA4335"
                    d="M12 10.2v3.9h5.5c-.2 1.3-1.5 3.8-5.5 3.8-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.3 14.6 2.4 12 2.4 6.7 2.4 2.4 6.7 2.4 12s4.3 9.6 9.6 9.6c5.5 0 9.2-3.9 9.2-9.4 0-.6-.1-1.1-.2-1.6H12z"
                  />
                  <path
                    fill="#34A853"
                    d="M3.5 7.4l3.2 2.3C7.6 7.9 9.6 6.4 12 6.4c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.3 14.6 2.4 12 2.4 8.3 2.4 5.1 4.5 3.5 7.4z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M12 21.6c2.5 0 4.7-.8 6.3-2.3l-2.9-2.4c-.8.6-1.9 1-3.4 1-3.9 0-5.2-2.5-5.5-3.8l-3.2 2.5C5 19.5 8.2 21.6 12 21.6z"
                  />
                  <path
                    fill="#4285F4"
                    d="M21.2 12.2c0-.6-.1-1.1-.2-1.6H12v3.9h5.5c-.3 1.2-1 2.2-2 2.9l2.9 2.4c1.7-1.6 2.8-4 2.8-7.6z"
                  />
                </svg>
                <span>{authBusy ? 'Memproses Masuk...' : 'Masuk dengan Akun Google'}</span>
              </button>

              <div className="pt-4 border-t border-slate-100 text-xs text-slate-500 space-y-1">
                <p className="font-medium text-slate-700">Data Awal Siap Pakai</p>
                <p className="leading-relaxed">
                  Saat login pertama kali, database 218 siswa awal SD Negeri Sindangsari 04 disiapkan otomatis dan dapat langsung Anda perbarui dengan upload file Excel Anda.
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>

      <footer className="py-4 px-6 border-t border-slate-200 bg-white text-center text-xs text-slate-500">
        Sistem Manajemen &amp; Mutasi Siswa · Autentikasi Terverifikasi Google &amp; Firestore
      </footer>
    </div>
  );
}
