import { useEffect, useRef, useState } from 'react';
import {
  BarChart3,
  CloudUpload,
  LogOut,
  RotateCcw,
  SlidersHorizontal,
  User,
  UserMinus,
  UserPlus,
  Users,
} from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LoginView } from './components/LoginView';
import { MasterSiswaView } from './components/MasterSiswaView';
import {
  ResetConfirmModal,
  SchoolSettingsModal,
  StudentFormModal,
  ToastContainer,
  UploadExcelModal,
} from './components/Modals';
import { MutasiKeluarView } from './components/MutasiKeluarView';
import { MutasiMasukView } from './components/MutasiMasukView';
import { RekapView } from './components/RekapView';
import { StudentProvider, useStudents } from './context/StudentContext';
import { StudentRecord } from './types/student';

type TabKey = 'rekap' | 'masuk' | 'keluar' | 'master';

function MainWorkspace() {
  const {
    user,
    authReady,
    dataLoading,
    workspace,
    students,
    mutasiMasuk,
    mutasiKeluar,
    logout,
  } = useStudents();

  const [activeTab, setActiveTab] = useState<TabKey>('rekap');
  const [uploadOpen, setUploadOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [studentModalOpen, setStudentModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<StudentRecord | null>(null);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const accountMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (accountMenuRef.current && !accountMenuRef.current.contains(e.target as Node)) {
        setAccountMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  if (!authReady) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 border-2 border-slate-300 border-t-slate-900 rounded-full animate-spin mx-auto" />
          <p className="text-sm font-medium text-slate-600">Memeriksa sesi pengguna...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <LoginView />;
  }

  if (!user.emailVerified) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 p-6 text-center space-y-4">
          <h2 className="text-lg font-bold text-slate-900">Verifikasi Email Diperlukan</h2>
          <p className="text-sm text-slate-600">
            Akun <strong>{user.email}</strong> belum terverifikasi. Silakan gunakan akun Google terverifikasi untuk mengakses data siswa.
          </p>
          <button
            type="button"
            onClick={logout}
            className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold cursor-pointer"
          >
            Keluar
          </button>
        </div>
      </div>
    );
  }

  const totalActiveMaster =
    students.length - mutasiKeluar.length + mutasiMasuk.length;

  const navItems: {
    key: TabKey;
    label: string;
    shortLabel: string;
    icon: typeof BarChart3;
    count?: number;
  }[] = [
    { key: 'rekap', label: 'Rekap Rombel', shortLabel: 'Rekap', icon: BarChart3 },
    {
      key: 'masuk',
      label: 'Mutasi Masuk',
      shortLabel: 'Masuk',
      icon: UserPlus,
      count: mutasiMasuk.length,
    },
    {
      key: 'keluar',
      label: 'Mutasi Keluar',
      shortLabel: 'Keluar',
      icon: UserMinus,
      count: mutasiKeluar.length,
    },
    {
      key: 'master',
      label: 'Master Siswa',
      shortLabel: 'Siswa',
      icon: Users,
      count: totalActiveMaster,
    },
  ];

  const brandName = workspace?.schoolName || 'SDN Sindangsari 04';

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col pb-20 md:pb-8">
      {/* Top Bar: 3-Zone Contract on Desktop, Compact 48px Sticky Header on Mobile */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200 no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-12 md:h-16 flex items-center justify-between gap-4 md:gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('rekap')}
            className="text-sm sm:text-base font-extrabold tracking-tight text-slate-900 whitespace-nowrap truncate max-w-[200px] sm:max-w-xs text-left cursor-pointer"
          >
            {brandName}
          </button>

          {/* Zone 2: Desktop Single-Line Typography Navigation Links */}
          <nav className="hidden md:flex items-center gap-6" aria-label="Navigasi Utama">
            {navItems.map((item) => {
              const active = activeTab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setActiveTab(item.key)}
                  className={`py-2 text-sm whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
                    active
                      ? 'border-blue-700 text-slate-900 font-semibold'
                      : 'border-transparent text-slate-600 hover:text-slate-900 font-medium'
                  }`}
                >
                  <span>{item.label}</span>
                  {typeof item.count === 'number' && (
                    <span className="ml-1.5 text-xs font-mono tabular-nums text-slate-400">
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Primary Action + Account Menu */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setUploadOpen(true)}
              className="min-h-[38px] md:min-h-[40px] inline-flex items-center gap-2 px-3 md:px-4 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              <CloudUpload className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">Upload Excel</span>
              <span className="sm:hidden">Upload</span>
            </button>

            <div className="relative" ref={accountMenuRef}>
              <button
                type="button"
                onClick={() => setAccountMenuOpen((o) => !o)}
                aria-label="Menu Akun Pengguna"
                className="min-h-[38px] min-w-[38px] md:min-h-[40px] md:min-w-[40px] rounded-xl border border-slate-200 bg-white hover:bg-slate-50 flex items-center justify-center overflow-hidden cursor-pointer"
              >
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName || 'Pengguna'}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <User className="w-4 h-4 text-slate-700" />
                )}
              </button>

              {accountMenuOpen && (
                <div className="absolute right-0 mt-2 w-64 bg-white rounded-2xl border border-slate-200 shadow-xl py-2 z-50">
                  <div className="px-4 py-2.5 border-b border-slate-100">
                    <p className="text-xs font-bold text-slate-900 truncate">
                      {user.displayName || 'Operator Sekolah'}
                    </p>
                    <p className="text-[11px] text-slate-500 truncate">{user.email}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setAccountMenuOpen(false);
                      setSettingsOpen(true);
                    }}
                    className="w-full min-h-[44px] px-4 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2.5 cursor-pointer"
                  >
                    <SlidersHorizontal className="w-4 h-4 text-slate-500" />
                    <span>Pengaturan Sekolah</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAccountMenuOpen(false);
                      setResetOpen(true);
                    }}
                    className="w-full min-h-[44px] px-4 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2.5 cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4 text-slate-500" />
                    <span>Reset ke Data Awal Dapodik</span>
                  </button>
                  <div className="my-1 border-t border-slate-100" />
                  <button
                    type="button"
                    onClick={() => {
                      setAccountMenuOpen(false);
                      logout();
                    }}
                    className="w-full min-h-[44px] px-4 py-2 text-left text-xs font-semibold text-rose-700 hover:bg-rose-50 flex items-center gap-2.5 cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Keluar Akun</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Print-Only Official School Header */}
      <div className="print-only max-w-7xl mx-auto px-6 pt-4 pb-2 border-b-2 border-slate-900 mb-4 text-center">
        <p className="text-xs font-semibold uppercase tracking-wider">
          Pemerintah Kabupaten Bekasi · Dinas Pendidikan
        </p>
        <h2 className="text-xl font-extrabold uppercase">
          {workspace?.schoolName || 'SD NEGERI SINDANGSARI 04'}
        </h2>
        <p className="text-xs text-slate-600">
          {workspace?.district || 'Kecamatan Cabangbungin, Kabupaten Bekasi'}
        </p>
        <p className="text-xs font-semibold mt-2">
          LAPORAN REKAPITULASI PESERTA DIDIK &amp; MUTASI PER ROMBONGAN BELAJAR
        </p>
      </div>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-6">
        {dataLoading ? (
          <div className="space-y-4">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className="h-28 rounded-2xl bg-white border border-slate-200 animate-pulse"
                />
              ))}
            </div>
            <div className="h-72 rounded-2xl bg-white border border-slate-200 animate-pulse" />
          </div>
        ) : (
          <>
            {activeTab === 'rekap' && (
              <RekapView onOpenSettings={() => setSettingsOpen(true)} />
            )}
            {activeTab === 'masuk' && <MutasiMasukView />}
            {activeTab === 'keluar' && <MutasiKeluarView />}
            {activeTab === 'master' && (
              <MasterSiswaView
                onAddStudent={() => {
                  setEditingStudent(null);
                  setStudentModalOpen(true);
                }}
                onEditStudent={(student) => {
                  setEditingStudent(student);
                  setStudentModalOpen(true);
                }}
              />
            )}
          </>
        )}
      </main>

      {/* Mobile Fixed Bottom Tab Bar (56px height + safe-area, Thumb Reach Zone) */}
      <nav
        aria-label="Navigasi Ponsel"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 pb-safe no-print"
      >
        <div className="grid grid-cols-4 h-14 items-center">
          {navItems.map((item) => {
            const active = activeTab === item.key;
            const Icon = item.icon;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setActiveTab(item.key)}
                className={`h-full min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
                  active ? 'text-blue-700' : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[11px] font-semibold tracking-tight leading-none">
                  {item.shortLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Modals & Toasts */}
      <UploadExcelModal open={uploadOpen} onClose={() => setUploadOpen(false)} />
      <ResetConfirmModal open={resetOpen} onClose={() => setResetOpen(false)} />
      <SchoolSettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />
      <StudentFormModal
        open={studentModalOpen}
        editingStudent={editingStudent}
        onClose={() => {
          setStudentModalOpen(false);
          setEditingStudent(null);
        }}
      />
      <ToastContainer />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <StudentProvider>
        <MainWorkspace />
      </StudentProvider>
    </ErrorBoundary>
  );
}
