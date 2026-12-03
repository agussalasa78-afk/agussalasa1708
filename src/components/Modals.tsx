import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  CloudUpload,
  FileSpreadsheet,
  Info,
  X,
} from 'lucide-react';
import { StudentFormInput, useStudents } from '../context/StudentContext';
import { Gender, StudentRecord } from '../types/student';
import { parseDapodikExcel } from '../utils/excelUtils';

/* =========================================================
   TOAST CONTAINER
   ========================================================= */
export function ToastContainer() {
  const { toasts, dismissToast } = useStudents();
  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-20 md:bottom-5 right-4 left-4 md:left-auto z-50 flex flex-col gap-2 md:max-w-sm pointer-events-none no-print">
      {toasts.map((t) => {
        const tone =
          t.type === 'success'
            ? 'bg-emerald-950 border-emerald-800 text-white'
            : t.type === 'error'
              ? 'bg-rose-950 border-rose-800 text-white'
              : 'bg-slate-900 border-slate-700 text-white';

        const Icon =
          t.type === 'success' ? CheckCircle2 : t.type === 'error' ? AlertTriangle : Info;

        return (
          <div
            key={t.id}
            className={`pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-xl border shadow-lg text-xs leading-relaxed ${tone}`}
          >
            <Icon className="w-4 h-4 shrink-0" />
            <span className="flex-1">{t.message}</span>
            <button
              type="button"
              onClick={() => dismissToast(t.id)}
              aria-label="Tutup notifikasi"
              className="p-1 opacity-75 hover:opacity-100 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}

/* =========================================================
   UPLOAD EXCEL / DAPODIK MODAL
   ========================================================= */
export function UploadExcelModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { importStudentsFromExcel, showToast, syncingBulk } = useStudents();
  const [keepMutasi, setKeepMutasi] = useState(true);
  const [dragging, setDragging] = useState(false);

  if (!open) return null;

  const processFile = async (file: File) => {
    try {
      const parsed = await parseDapodikExcel(file);
      await importStudentsFromExcel(parsed, file.name, keepMutasi);
      onClose();
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Gagal membaca file Excel. Pastikan format sesuai.';
      showToast(msg, 'error');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 no-print">
      <div className="bg-white rounded-t-3xl sm:rounded-2xl max-w-lg w-full border border-slate-200 overflow-hidden shadow-2xl">
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <FileSpreadsheet className="w-5 h-5 text-emerald-400" />
            <h3 className="font-bold text-base">Upload Data Siswa (Excel / Dapodik)</h3>
          </div>
          <button
            type="button"
            disabled={syncingBulk}
            onClick={onClose}
            aria-label="Tutup"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center text-slate-300 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 space-y-1">
            <p className="font-bold text-slate-900">Kompatibilitas Template Otomatis</p>
            <p className="leading-relaxed">
              Mendukung file unduhan Daftar PD Dapodik (<span className="font-mono">daftar_pd-*.xlsx</span>) maupun file Excel/CSV standar yang memuat kolom <strong>Nama</strong>, <strong>JK</strong> (L/P), dan <strong>Rombel</strong>.
            </p>
          </div>

          <label
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              const f = e.dataTransfer.files?.[0];
              if (f && !syncingBulk) processFile(f);
            }}
            className={`flex flex-col items-center justify-center w-full h-44 border-2 border-dashed rounded-2xl transition-colors p-5 text-center cursor-pointer ${
              dragging
                ? 'border-blue-600 bg-blue-50'
                : 'border-slate-300 bg-slate-50 hover:border-blue-600 hover:bg-blue-50/40'
            }`}
          >
            <div className="w-12 h-12 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center mb-3">
              <CloudUpload className="w-6 h-6" />
            </div>
            <p className="text-sm font-semibold text-slate-800">
              {syncingBulk
                ? 'Menyimpan data ke cloud...'
                : 'Ketuk untuk memilih file atau seret ke sini'}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Format: <strong>.xlsx</strong>, <strong>.xls</strong>, atau <strong>.csv</strong>
            </p>
            <input
              type="file"
              accept=".xlsx,.xls,.csv"
              disabled={syncingBulk}
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) processFile(f);
                e.target.value = '';
              }}
              className="hidden"
            />
          </label>

          <label className="inline-flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer min-h-[40px]">
            <input
              type="checkbox"
              checked={keepMutasi}
              disabled={syncingBulk}
              onChange={(e) => setKeepMutasi(e.target.checked)}
              className="w-4 h-4 rounded text-blue-600 focus:ring-blue-600"
            />
            <span>Pertahankan riwayat mutasi masuk/keluar yang sudah dicatat</span>
          </label>
        </div>

        <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex justify-end">
          <button
            type="button"
            disabled={syncingBulk}
            onClick={onClose}
            className="min-h-[44px] px-4 py-2 rounded-xl text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 cursor-pointer"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}

/* =========================================================
   RESET CONFIRMATION MODAL
   ========================================================= */
export function ResetConfirmModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { resetToInitialDataset, syncingBulk } = useStudents();
  if (!open) return null;

  const handleConfirm = async () => {
    await resetToInitialDataset();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 no-print">
      <div className="bg-white rounded-2xl max-w-md w-full border border-slate-200 overflow-hidden shadow-2xl">
        <div className="p-6 text-center space-y-3">
          <div className="w-12 h-12 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center mx-auto">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-slate-900">
            Kembalikan ke Data Awal Dapodik?
          </h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            Tindakan ini akan memuat ulang <strong>218 data siswa awal SD Negeri Sindangsari 04</strong> dan menghapus catatan mutasi yang tersimpan di akun Anda.
          </p>
        </div>
        <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex justify-end gap-2">
          <button
            type="button"
            disabled={syncingBulk}
            onClick={onClose}
            className="min-h-[44px] px-4 py-2 rounded-xl text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 cursor-pointer"
          >
            Batal
          </button>
          <button
            type="button"
            disabled={syncingBulk}
            onClick={handleConfirm}
            className="min-h-[44px] px-4 py-2 rounded-xl text-xs font-semibold text-white bg-rose-700 hover:bg-rose-800 disabled:opacity-60 cursor-pointer"
          >
            {syncingBulk ? 'Memulihkan...' : 'Ya, Reset Data'}
          </button>
        </div>
      </div>
    </div>
  );
}

/* =========================================================
   SCHOOL SETTINGS MODAL
   ========================================================= */
export function SchoolSettingsModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { workspace, updateSchoolSettings } = useStudents();
  const [schoolName, setSchoolName] = useState(
    workspace?.schoolName || 'SD NEGERI SINDANGSARI 04'
  );
  const [district, setDistrict] = useState(
    workspace?.district || 'Kec. Cabangbungin, Kab. Bekasi'
  );
  const [capacity, setCapacity] = useState(
    String(workspace?.rombelCapacityLimit || 32)
  );
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open && workspace) {
      setSchoolName(workspace.schoolName);
      setDistrict(workspace.district);
      setCapacity(String(workspace.rombelCapacityLimit || 32));
    }
  }, [open, workspace]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateSchoolSettings(schoolName, district, Number(capacity) || 32);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 no-print">
      <div className="bg-white rounded-t-3xl sm:rounded-2xl max-w-md w-full border border-slate-200 overflow-hidden shadow-2xl">
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <h3 className="font-bold text-base">Pengaturan Identitas Sekolah</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center text-slate-300 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Nama Sekolah <span className="text-rose-600">*</span>
            </label>
            <input
              type="text"
              required
              maxLength={150}
              value={schoolName}
              onChange={(e) => setSchoolName(e.target.value)}
              className="w-full min-h-[44px] px-3 py-2 text-sm rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-600 outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Kecamatan / Kabupaten
            </label>
            <input
              type="text"
              maxLength={150}
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              className="w-full min-h-[44px] px-3 py-2 text-sm rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-600 outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Batas Maksimal Siswa per Rombel
            </label>
            <input
              type="number"
              min={1}
              max={100}
              required
              value={capacity}
              onChange={(e) => setCapacity(e.target.value)}
              className="w-full min-h-[44px] px-3 py-2 text-sm font-mono rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-600 outline-none"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 py-2 rounded-xl text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] px-4 py-2 rounded-xl text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-60 cursor-pointer"
            >
              {saving ? 'Menyimpan...' : 'Simpan Pengaturan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* =========================================================
   ADD / EDIT STUDENT MODAL
   ========================================================= */
export function StudentFormModal({
  open,
  editingStudent,
  onClose,
}: {
  open: boolean;
  editingStudent: StudentRecord | null;
  onClose: () => void;
}) {
  const { rombels, addSingleStudent, updateSingleStudent } = useStudents();
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState<StudentFormInput>({
    nama: '',
    rombel: rombels[0] || 'Kelas 1',
    nipd: '',
    jk: 'L',
    nisn: '',
    tempatLahir: '',
    tanggalLahir: '',
    nik: '',
    agama: 'Islam',
    alamat: '',
    sekolahAsal: '',
  });

  useEffect(() => {
    if (open) {
      if (editingStudent) {
        setForm({
          nama: editingStudent.nama,
          rombel: editingStudent.rombel,
          nipd: editingStudent.nipd || '',
          jk: editingStudent.jk,
          nisn: editingStudent.nisn || '',
          tempatLahir: editingStudent.tempatLahir || '',
          tanggalLahir: editingStudent.tanggalLahir || '',
          nik: editingStudent.nik || '',
          agama: editingStudent.agama || 'Islam',
          alamat: editingStudent.alamat || '',
          sekolahAsal: editingStudent.sekolahAsal || '',
        });
      } else {
        setForm({
          nama: '',
          rombel: rombels[0] || 'Kelas 1',
          nipd: '',
          jk: 'L',
          nisn: '',
          tempatLahir: '',
          tanggalLahir: '',
          nik: '',
          agama: 'Islam',
          alamat: '',
          sekolahAsal: '',
        });
      }
    }
  }, [open, editingStudent, rombels]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.nama.trim()) return;
    setSaving(true);
    try {
      if (editingStudent) {
        await updateSingleStudent(editingStudent.id, form);
      } else {
        await addSingleStudent(form);
      }
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 no-print">
      <div className="bg-white rounded-t-3xl sm:rounded-2xl max-w-lg w-full max-h-[90vh] flex flex-col border border-slate-200 overflow-hidden shadow-2xl">
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between shrink-0">
          <h3 className="font-bold text-base">
            {editingStudent ? 'Edit Data Peserta Didik' : 'Tambah Peserta Didik Baru'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center text-slate-300 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-3.5 overflow-y-auto">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Nama Lengkap <span className="text-rose-600">*</span>
            </label>
            <input
              type="text"
              required
              maxLength={150}
              value={form.nama}
              onChange={(e) => setForm({ ...form, nama: e.target.value })}
              className="w-full min-h-[44px] px-3 py-2 text-sm rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-600 outline-none uppercase"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Rombel <span className="text-rose-600">*</span>
              </label>
              <input
                type="text"
                list="rombel-suggestions"
                required
                maxLength={50}
                value={form.rombel}
                onChange={(e) => setForm({ ...form, rombel: e.target.value })}
                className="w-full min-h-[44px] px-3 py-2 text-sm rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-600 outline-none"
              />
              <datalist id="rombel-suggestions">
                {rombels.map((r) => (
                  <option key={r} value={r} />
                ))}
              </datalist>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Jenis Kelamin <span className="text-rose-600">*</span>
              </label>
              <select
                value={form.jk}
                onChange={(e) => setForm({ ...form, jk: e.target.value as Gender })}
                className="w-full min-h-[44px] px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white focus:ring-2 focus:ring-blue-600 outline-none"
              >
                <option value="L">Laki-laki (L)</option>
                <option value="P">Perempuan (P)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">NISN</label>
              <input
                type="text"
                maxLength={20}
                value={form.nisn}
                onChange={(e) => setForm({ ...form, nisn: e.target.value })}
                className="w-full min-h-[44px] px-3 py-2 text-sm font-mono rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-600 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">NIK</label>
              <input
                type="text"
                maxLength={25}
                value={form.nik}
                onChange={(e) => setForm({ ...form, nik: e.target.value })}
                className="w-full min-h-[44px] px-3 py-2 text-sm font-mono rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-600 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">NIPD</label>
              <input
                type="text"
                maxLength={30}
                value={form.nipd}
                onChange={(e) => setForm({ ...form, nipd: e.target.value })}
                className="w-full min-h-[44px] px-3 py-2 text-sm font-mono rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-600 outline-none"
              />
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
                value={form.tempatLahir}
                onChange={(e) => setForm({ ...form, tempatLahir: e.target.value })}
                className="w-full min-h-[44px] px-3 py-2 text-sm rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-600 outline-none uppercase"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Tanggal Lahir
              </label>
              <input
                type="date"
                value={form.tanggalLahir}
                onChange={(e) => setForm({ ...form, tanggalLahir: e.target.value })}
                className="w-full min-h-[44px] px-3 py-2 text-sm rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-600 outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Alamat</label>
            <input
              type="text"
              maxLength={250}
              value={form.alamat}
              onChange={(e) => setForm({ ...form, alamat: e.target.value })}
              className="w-full min-h-[44px] px-3 py-2 text-sm rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-600 outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 py-2 rounded-xl text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] px-4 py-2 rounded-xl text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-60 cursor-pointer"
            >
              {saving ? 'Menyimpan...' : editingStudent ? 'Simpan Perubahan' : 'Tambah Siswa'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
