import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { INITIAL_STUDENTS, InitialStudentSeed } from '../data/initialStudents';
import {
  OperationType,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  testConnection,
} from '../lib/firebase';
import {
  ActiveStudentOption,
  FIELD_LIMITS,
  Gender,
  JenisMutasiKeluar,
  MutasiKeluarRecord,
  MutasiMasukRecord,
  RombelStat,
  StudentRecord,
  WorkspaceConfig,
  clampString,
  sanitizeId,
} from '../types/student';

export interface ToastMessage {
  id: string;
  message: string;
  type: 'success' | 'error' | 'info';
}

export interface AddMutasiMasukInput {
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
}

export interface AddMutasiKeluarInput {
  student: ActiveStudentOption;
  tanggal: string;
  noSurat: string;
  jenis: JenisMutasiKeluar;
  sekolahTujuan: string;
  alasan: string;
}

export interface StudentFormInput {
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
}

interface StudentContextValue {
  user: User | null;
  authReady: boolean;
  authBusy: boolean;
  dataLoading: boolean;
  syncingBulk: boolean;
  connectionOk: boolean;
  workspace: WorkspaceConfig | null;
  students: StudentRecord[];
  mutasiMasuk: MutasiMasukRecord[];
  mutasiKeluar: MutasiKeluarRecord[];
  rombels: string[];
  rombelStats: RombelStat[];
  activeStudents: ActiveStudentOption[];
  toasts: ToastMessage[];
  showToast: (message: string, type?: 'success' | 'error' | 'info') => void;
  dismissToast: (id: string) => void;
  loginWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  addMutasiMasuk: (input: AddMutasiMasukInput) => Promise<void>;
  deleteMutasiMasuk: (entryId: string) => Promise<void>;
  addMutasiKeluar: (input: AddMutasiKeluarInput) => Promise<void>;
  cancelMutasiKeluar: (entryId: string) => Promise<void>;
  addSingleStudent: (input: StudentFormInput) => Promise<void>;
  updateSingleStudent: (studentId: string, input: StudentFormInput) => Promise<void>;
  deleteSingleStudent: (studentId: string) => Promise<void>;
  importStudentsFromExcel: (
    parsed: InitialStudentSeed[],
    fileName: string,
    keepMutasi: boolean
  ) => Promise<void>;
  resetToInitialDataset: () => Promise<void>;
  updateSchoolSettings: (
    schoolName: string,
    district: string,
    rombelCapacityLimit: number
  ) => Promise<void>;
}

const StudentContext = createContext<StudentContextValue | null>(null);

const DEFAULT_ROMBELS = [
  'Kelas 1',
  'Kelas 2',
  'Kelas 3',
  'Kelas 4',
  'Kelas 5.A',
  'Kelas 5.B',
  'Kelas 6',
];

async function commitInChunks(
  ops: ((batch: ReturnType<typeof writeBatch>) => void)[],
  chunkSize = 400
): Promise<void> {
  for (let i = 0; i < ops.length; i += chunkSize) {
    const batch = writeBatch(db);
    const slice = ops.slice(i, i + chunkSize);
    slice.forEach((apply) => apply(batch));
    await batch.commit();
  }
}

export function StudentProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [dataLoading, setDataLoading] = useState(false);
  const [syncingBulk, setSyncingBulk] = useState(false);
  const [connectionOk, setConnectionOk] = useState(true);

  const [workspace, setWorkspace] = useState<WorkspaceConfig | null>(null);
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [mutasiMasuk, setMutasiMasuk] = useState<MutasiMasukRecord[]>([]);
  const [mutasiKeluar, setMutasiKeluar] = useState<MutasiKeluarRecord[]>([]);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const showToast = useCallback(
    (message: string, type: 'success' | 'error' | 'info' = 'success') => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { id, message, type }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4000);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Validate Firestore connectivity on boot
  useEffect(() => {
    testConnection().then((ok) => setConnectionOk(ok));
  }, []);

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (!firebaseUser) {
        setWorkspace(null);
        setStudents([]);
        setMutasiMasuk([]);
        setMutasiKeluar([]);
      }
    });
    return () => unsub();
  }, []);

  const seedInitialWorkspace = useCallback(async (uid: string) => {
    const metaRef = doc(db, 'users', uid, 'meta', 'workspace');
    const ops: ((batch: ReturnType<typeof writeBatch>) => void)[] = [];

    ops.push((batch) => {
      batch.set(metaRef, {
        ownerId: uid,
        schoolName: 'SD NEGERI SINDANGSARI 04',
        district: 'Kec. Cabangbungin, Kab. Bekasi',
        lastSyncSource: 'Template Dapodik SDN Sindangsari 04 (218 Siswa)',
        rombelCapacityLimit: 32,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    INITIAL_STUDENTS.forEach((s) => {
      const studentRef = doc(db, 'users', uid, 'students', s.id);
      ops.push((batch) => {
        batch.set(studentRef, {
          ownerId: uid,
          nama: clampString(s.nama, FIELD_LIMITS.nama, 'TANPA NAMA'),
          rombel: clampString(s.rombel, FIELD_LIMITS.rombel, 'Tanpa Rombel'),
          nipd: clampString(s.nipd, FIELD_LIMITS.nipd),
          jk: s.jk,
          nisn: clampString(s.nisn, FIELD_LIMITS.nisn),
          tempatLahir: clampString(s.tempatLahir, FIELD_LIMITS.tempatLahir),
          tanggalLahir: clampString(s.tanggalLahir, FIELD_LIMITS.tanggalLahir),
          nik: clampString(s.nik, FIELD_LIMITS.nik),
          agama: clampString(s.agama, FIELD_LIMITS.agama),
          alamat: clampString(s.alamat, FIELD_LIMITS.alamat),
          sekolahAsal: clampString(s.sekolahAsal, FIELD_LIMITS.sekolahAsal),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
    });

    await commitInChunks(ops, 400);
  }, []);

  // Firestore real-time listeners (strictly gated on authReady && user && user.emailVerified)
  useEffect(() => {
    if (!authReady || !user || !user.emailVerified) {
      setDataLoading(false);
      return;
    }

    let cancelled = false;
    setDataLoading(true);
    const uid = user.uid;

    const metaPath = `users/${uid}/meta/workspace`;
    const studentsPath = `users/${uid}/students`;
    const masukPath = `users/${uid}/mutasiMasuk`;
    const keluarPath = `users/${uid}/mutasiKeluar`;

    let unsubMeta: (() => void) | undefined;
    let unsubStudents: (() => void) | undefined;
    let unsubMasuk: (() => void) | undefined;
    let unsubKeluar: (() => void) | undefined;

    (async () => {
      try {
        const metaRef = doc(db, 'users', uid, 'meta', 'workspace');
        const snap = await getDoc(metaRef);
        if (!snap.exists() && !cancelled) {
          await seedInitialWorkspace(uid);
        }
      } catch (err) {
        if (!cancelled) {
          handleFirestoreError(err, OperationType.GET, metaPath);
        }
        return;
      }

      if (cancelled) return;

      unsubMeta = onSnapshot(
        doc(db, 'users', uid, 'meta', 'workspace'),
        (snap) => {
          if (snap.exists()) {
            setWorkspace(snap.data() as WorkspaceConfig);
          }
        },
        (err) => handleFirestoreError(err, OperationType.GET, metaPath)
      );

      unsubStudents = onSnapshot(
        query(collection(db, studentsPath), where('ownerId', '==', uid)),
        (snapshot) => {
          const list: StudentRecord[] = snapshot.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<StudentRecord, 'id'>),
          }));
          list.sort((a, b) => {
            const rCmp = a.rombel.localeCompare(b.rombel, 'id', { numeric: true });
            return rCmp !== 0 ? rCmp : a.nama.localeCompare(b.nama, 'id');
          });
          setStudents(list);
          setDataLoading(false);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, studentsPath)
      );

      unsubMasuk = onSnapshot(
        query(collection(db, masukPath), where('ownerId', '==', uid)),
        (snapshot) => {
          const list: MutasiMasukRecord[] = snapshot.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<MutasiMasukRecord, 'id'>),
          }));
          list.sort((a, b) => b.tanggal.localeCompare(a.tanggal));
          setMutasiMasuk(list);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, masukPath)
      );

      unsubKeluar = onSnapshot(
        query(collection(db, keluarPath), where('ownerId', '==', uid)),
        (snapshot) => {
          const list: MutasiKeluarRecord[] = snapshot.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<MutasiKeluarRecord, 'id'>),
          }));
          list.sort((a, b) => b.tanggal.localeCompare(a.tanggal));
          setMutasiKeluar(list);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, keluarPath)
      );
    })();

    return () => {
      cancelled = true;
      unsubMeta?.();
      unsubStudents?.();
      unsubMasuk?.();
      unsubKeluar?.();
    };
  }, [authReady, user, seedInitialWorkspace]);

  const loginWithGoogle = useCallback(async () => {
    setAuthBusy(true);
    try {
      await signInWithPopup(auth, googleProvider);
      showToast('Berhasil masuk ke sistem administrasi siswa.', 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal masuk dengan Google.';
      if (!msg.includes('popup-closed-by-user')) {
        showToast('Login dibatalkan atau gagal. Silakan coba kembali.', 'error');
      }
    } finally {
      setAuthBusy(false);
    }
  }, [showToast]);

  const logout = useCallback(async () => {
    setAuthBusy(true);
    try {
      await signOut(auth);
      showToast('Anda telah keluar dari sesi.', 'info');
    } catch {
      showToast('Gagal keluar dari sesi.', 'error');
    } finally {
      setAuthBusy(false);
    }
  }, [showToast]);

  const addMutasiMasuk = useCallback(
    async (input: AddMutasiMasukInput) => {
      if (!user) return;
      const uid = user.uid;
      const entryId = sanitizeId(`MM-${Date.now()}`, 'MM');
      const path = `users/${uid}/mutasiMasuk/${entryId}`;
      try {
        await setDoc(doc(db, 'users', uid, 'mutasiMasuk', entryId), {
          ownerId: uid,
          tanggal: clampString(input.tanggal, FIELD_LIMITS.tanggal, new Date().toISOString().slice(0, 10)),
          noSurat: clampString(input.noSurat, FIELD_LIMITS.noSurat, '-'),
          nama: clampString(input.nama.toUpperCase(), FIELD_LIMITS.nama, 'TANPA NAMA'),
          nisn: clampString(input.nisn, FIELD_LIMITS.nisn),
          nik: clampString(input.nik, FIELD_LIMITS.nik),
          jk: input.jk,
          rombel: clampString(input.rombel, FIELD_LIMITS.rombel, 'Kelas 1'),
          tempatLahir: clampString(input.tempatLahir.toUpperCase(), FIELD_LIMITS.tempatLahir),
          tanggalLahir: clampString(input.tanggalLahir, FIELD_LIMITS.tanggalLahir),
          sekolahAsal: clampString(input.sekolahAsal.toUpperCase(), FIELD_LIMITS.sekolahAsal, '-'),
          alasan: clampString(input.alasan, FIELD_LIMITS.alasan, 'Pindah Sekolah'),
          createdAt: serverTimestamp(),
        });
        showToast(`Siswa ${input.nama.toUpperCase()} ditambahkan ke ${input.rombel}.`, 'success');
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, path);
      }
    },
    [user, showToast]
  );

  const deleteMutasiMasuk = useCallback(
    async (entryId: string) => {
      if (!user) return;
      const uid = user.uid;
      const path = `users/${uid}/mutasiMasuk/${entryId}`;
      try {
        await deleteDoc(doc(db, 'users', uid, 'mutasiMasuk', entryId));
        showToast('Catatan mutasi masuk berhasil dihapus.', 'info');
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, path);
      }
    },
    [user, showToast]
  );

  const addMutasiKeluar = useCallback(
    async (input: AddMutasiKeluarInput) => {
      if (!user) return;
      const uid = user.uid;
      const entryId = sanitizeId(`MK-${Date.now()}`, 'MK');
      const path = `users/${uid}/mutasiKeluar/${entryId}`;
      try {
        await setDoc(doc(db, 'users', uid, 'mutasiKeluar', entryId), {
          ownerId: uid,
          studentId: sanitizeId(input.student.id, 'PD'),
          sourceType: input.student.sourceType,
          nama: clampString(input.student.nama, FIELD_LIMITS.nama, 'TANPA NAMA'),
          nisn: clampString(input.student.nisn, FIELD_LIMITS.nisn, '-'),
          nik: clampString(input.student.nik, FIELD_LIMITS.nik, '-'),
          jk: input.student.jk,
          rombel: clampString(input.student.rombel, FIELD_LIMITS.rombel, 'Kelas 1'),
          tanggal: clampString(input.tanggal, FIELD_LIMITS.tanggal, new Date().toISOString().slice(0, 10)),
          noSurat: clampString(input.noSurat, FIELD_LIMITS.noSurat, '-'),
          jenis: input.jenis,
          sekolahTujuan: clampString(input.sekolahTujuan.toUpperCase(), FIELD_LIMITS.sekolahTujuan, '-'),
          alasan: clampString(input.alasan, FIELD_LIMITS.alasan, '-'),
          createdAt: serverTimestamp(),
        });
        showToast(`Mutasi keluar ${input.student.nama} (${input.student.rombel}) disimpan.`, 'success');
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, path);
      }
    },
    [user, showToast]
  );

  const cancelMutasiKeluar = useCallback(
    async (entryId: string) => {
      if (!user) return;
      const uid = user.uid;
      const path = `users/${uid}/mutasiKeluar/${entryId}`;
      try {
        await deleteDoc(doc(db, 'users', uid, 'mutasiKeluar', entryId));
        showToast('Mutasi keluar dibatalkan. Status siswa kembali Aktif.', 'info');
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, path);
      }
    },
    [user, showToast]
  );

  const addSingleStudent = useCallback(
    async (input: StudentFormInput) => {
      if (!user) return;
      const uid = user.uid;
      const studentId = sanitizeId(`PD-${Date.now()}`, 'PD');
      const path = `users/${uid}/students/${studentId}`;
      try {
        await setDoc(doc(db, 'users', uid, 'students', studentId), {
          ownerId: uid,
          nama: clampString(input.nama.toUpperCase(), FIELD_LIMITS.nama, 'TANPA NAMA'),
          rombel: clampString(input.rombel, FIELD_LIMITS.rombel, 'Kelas 1'),
          nipd: clampString(input.nipd, FIELD_LIMITS.nipd),
          jk: input.jk,
          nisn: clampString(input.nisn, FIELD_LIMITS.nisn),
          tempatLahir: clampString(input.tempatLahir.toUpperCase(), FIELD_LIMITS.tempatLahir),
          tanggalLahir: clampString(input.tanggalLahir, FIELD_LIMITS.tanggalLahir),
          nik: clampString(input.nik, FIELD_LIMITS.nik),
          agama: clampString(input.agama, FIELD_LIMITS.agama, 'Islam'),
          alamat: clampString(input.alamat, FIELD_LIMITS.alamat),
          sekolahAsal: clampString(input.sekolahAsal.toUpperCase(), FIELD_LIMITS.sekolahAsal),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        showToast(`Data siswa ${input.nama.toUpperCase()} berhasil ditambahkan.`, 'success');
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, path);
      }
    },
    [user, showToast]
  );

  const updateSingleStudent = useCallback(
    async (studentId: string, input: StudentFormInput) => {
      if (!user) return;
      const uid = user.uid;
      const path = `users/${uid}/students/${studentId}`;
      try {
        await updateDoc(doc(db, 'users', uid, 'students', studentId), {
          nama: clampString(input.nama.toUpperCase(), FIELD_LIMITS.nama, 'TANPA NAMA'),
          rombel: clampString(input.rombel, FIELD_LIMITS.rombel, 'Kelas 1'),
          nipd: clampString(input.nipd, FIELD_LIMITS.nipd),
          jk: input.jk,
          nisn: clampString(input.nisn, FIELD_LIMITS.nisn),
          tempatLahir: clampString(input.tempatLahir.toUpperCase(), FIELD_LIMITS.tempatLahir),
          tanggalLahir: clampString(input.tanggalLahir, FIELD_LIMITS.tanggalLahir),
          nik: clampString(input.nik, FIELD_LIMITS.nik),
          agama: clampString(input.agama, FIELD_LIMITS.agama, 'Islam'),
          alamat: clampString(input.alamat, FIELD_LIMITS.alamat),
          sekolahAsal: clampString(input.sekolahAsal.toUpperCase(), FIELD_LIMITS.sekolahAsal),
          updatedAt: serverTimestamp(),
        });
        showToast(`Data ${input.nama.toUpperCase()} diperbarui.`, 'success');
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    },
    [user, showToast]
  );

  const deleteSingleStudent = useCallback(
    async (studentId: string) => {
      if (!user) return;
      const uid = user.uid;
      const path = `users/${uid}/students/${studentId}`;
      try {
        await deleteDoc(doc(db, 'users', uid, 'students', studentId));
        showToast('Data siswa berhasil dihapus dari master.', 'info');
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, path);
      }
    },
    [user, showToast]
  );

  const importStudentsFromExcel = useCallback(
    async (parsed: InitialStudentSeed[], fileName: string, keepMutasi: boolean) => {
      if (!user) return;
      const uid = user.uid;
      setSyncingBulk(true);
      const path = `users/${uid}/students`;
      try {
        const ops: ((batch: ReturnType<typeof writeBatch>) => void)[] = [];

        students.forEach((existing) => {
          ops.push((batch) => batch.delete(doc(db, 'users', uid, 'students', existing.id)));
        });

        if (!keepMutasi) {
          mutasiMasuk.forEach((m) => {
            ops.push((batch) => batch.delete(doc(db, 'users', uid, 'mutasiMasuk', m.id)));
          });
          mutasiKeluar.forEach((k) => {
            ops.push((batch) => batch.delete(doc(db, 'users', uid, 'mutasiKeluar', k.id)));
          });
        }

        parsed.forEach((s, idx) => {
          const safeId = sanitizeId(`PD-${String(idx + 1).padStart(4, '0')}`, 'PD');
          ops.push((batch) => {
            batch.set(doc(db, 'users', uid, 'students', safeId), {
              ownerId: uid,
              nama: clampString(s.nama, FIELD_LIMITS.nama, 'TANPA NAMA'),
              rombel: clampString(s.rombel, FIELD_LIMITS.rombel, 'Tanpa Rombel'),
              nipd: clampString(s.nipd, FIELD_LIMITS.nipd),
              jk: s.jk,
              nisn: clampString(s.nisn, FIELD_LIMITS.nisn),
              tempatLahir: clampString(s.tempatLahir, FIELD_LIMITS.tempatLahir),
              tanggalLahir: clampString(s.tanggalLahir, FIELD_LIMITS.tanggalLahir),
              nik: clampString(s.nik, FIELD_LIMITS.nik),
              agama: clampString(s.agama, FIELD_LIMITS.agama),
              alamat: clampString(s.alamat, FIELD_LIMITS.alamat),
              sekolahAsal: clampString(s.sekolahAsal, FIELD_LIMITS.sekolahAsal),
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          });
        });

        const sourceLabel = clampString(
          `${fileName} (${new Date().toLocaleDateString('id-ID')})`,
          FIELD_LIMITS.lastSyncSource
        );
        ops.push((batch) => {
          batch.update(doc(db, 'users', uid, 'meta', 'workspace'), {
            lastSyncSource: sourceLabel,
            updatedAt: serverTimestamp(),
          });
        });

        await commitInChunks(ops, 400);
        showToast(
          `Berhasil mengimpor ${parsed.length} peserta didik dari ${fileName}.`,
          'success'
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, path);
      } finally {
        setSyncingBulk(false);
      }
    },
    [user, students, mutasiMasuk, mutasiKeluar, showToast]
  );

  const resetToInitialDataset = useCallback(async () => {
    if (!user) return;
    const uid = user.uid;
    setSyncingBulk(true);
    const path = `users/${uid}/students`;
    try {
      const ops: ((batch: ReturnType<typeof writeBatch>) => void)[] = [];

      students.forEach((existing) => {
        ops.push((batch) => batch.delete(doc(db, 'users', uid, 'students', existing.id)));
      });
      mutasiMasuk.forEach((m) => {
        ops.push((batch) => batch.delete(doc(db, 'users', uid, 'mutasiMasuk', m.id)));
      });
      mutasiKeluar.forEach((k) => {
        ops.push((batch) => batch.delete(doc(db, 'users', uid, 'mutasiKeluar', k.id)));
      });

      INITIAL_STUDENTS.forEach((s) => {
        ops.push((batch) => {
          batch.set(doc(db, 'users', uid, 'students', s.id), {
            ownerId: uid,
            nama: clampString(s.nama, FIELD_LIMITS.nama, 'TANPA NAMA'),
            rombel: clampString(s.rombel, FIELD_LIMITS.rombel, 'Tanpa Rombel'),
            nipd: clampString(s.nipd, FIELD_LIMITS.nipd),
            jk: s.jk,
            nisn: clampString(s.nisn, FIELD_LIMITS.nisn),
            tempatLahir: clampString(s.tempatLahir, FIELD_LIMITS.tempatLahir),
            tanggalLahir: clampString(s.tanggalLahir, FIELD_LIMITS.tanggalLahir),
            nik: clampString(s.nik, FIELD_LIMITS.nik),
            agama: clampString(s.agama, FIELD_LIMITS.agama),
            alamat: clampString(s.alamat, FIELD_LIMITS.alamat),
            sekolahAsal: clampString(s.sekolahAsal, FIELD_LIMITS.sekolahAsal),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        });
      });

      ops.push((batch) => {
        batch.update(doc(db, 'users', uid, 'meta', 'workspace'), {
          schoolName: 'SD NEGERI SINDANGSARI 04',
          district: 'Kec. Cabangbungin, Kab. Bekasi',
          lastSyncSource: 'Template Dapodik SDN Sindangsari 04 (218 Siswa)',
          rombelCapacityLimit: 32,
          updatedAt: serverTimestamp(),
        });
      });

      await commitInChunks(ops, 400);
      showToast('Data dikembalikan ke 218 siswa awal SDN Sindangsari 04.', 'info');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    } finally {
      setSyncingBulk(false);
    }
  }, [user, students, mutasiMasuk, mutasiKeluar, showToast]);

  const updateSchoolSettings = useCallback(
    async (schoolName: string, district: string, rombelCapacityLimit: number) => {
      if (!user) return;
      const uid = user.uid;
      const path = `users/${uid}/meta/workspace`;
      try {
        await updateDoc(doc(db, 'users', uid, 'meta', 'workspace'), {
          schoolName: clampString(schoolName, FIELD_LIMITS.schoolName, 'SD NEGERI SINDANGSARI 04'),
          district: clampString(district, FIELD_LIMITS.district),
          rombelCapacityLimit: Math.min(100, Math.max(1, Math.round(rombelCapacityLimit || 32))),
          updatedAt: serverTimestamp(),
        });
        showToast('Pengaturan sekolah berhasil disimpan.', 'success');
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    },
    [user, showToast]
  );

  const rombels = useMemo(() => {
    const set = new Set<string>(students.length === 0 ? DEFAULT_ROMBELS : []);
    students.forEach((s) => {
      if (s.rombel) set.add(s.rombel.trim());
    });
    mutasiMasuk.forEach((m) => {
      if (m.rombel) set.add(m.rombel.trim());
    });
    if (set.size === 0) {
      DEFAULT_ROMBELS.forEach((r) => set.add(r));
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'id', { numeric: true }));
  }, [students, mutasiMasuk]);

  const rombelStats = useMemo<RombelStat[]>(() => {
    return rombels.map((rombel) => {
      const awalList = students.filter((s) => s.rombel === rombel);
      const masukList = mutasiMasuk.filter((m) => m.rombel === rombel);
      const keluarList = mutasiKeluar.filter((k) => k.rombel === rombel);

      const awalL = awalList.filter((s) => s.jk === 'L').length;
      const awalP = awalList.filter((s) => s.jk === 'P').length;
      const masukL = masukList.filter((m) => m.jk === 'L').length;
      const masukP = masukList.filter((m) => m.jk === 'P').length;
      const keluarL = keluarList.filter((k) => k.jk === 'L').length;
      const keluarP = keluarList.filter((k) => k.jk === 'P').length;

      const akhirL = awalL + masukL - keluarL;
      const akhirP = awalP + masukP - keluarP;

      return {
        rombel,
        awalL,
        awalP,
        awalTotal: awalL + awalP,
        masukL,
        masukP,
        masukTotal: masukL + masukP,
        keluarL,
        keluarP,
        keluarTotal: keluarL + keluarP,
        akhirL,
        akhirP,
        akhirTotal: akhirL + akhirP,
      };
    });
  }, [rombels, students, mutasiMasuk, mutasiKeluar]);

  const activeStudents = useMemo<ActiveStudentOption[]>(() => {
    const keluarIds = new Set(mutasiKeluar.map((k) => k.studentId));
    const fromDapodik: ActiveStudentOption[] = students
      .filter((s) => !keluarIds.has(s.id))
      .map((s) => ({
        id: s.id,
        nama: s.nama,
        rombel: s.rombel,
        jk: s.jk,
        nisn: s.nisn,
        nik: s.nik,
        sourceType: 'Dapodik',
      }));
    const fromMasuk: ActiveStudentOption[] = mutasiMasuk
      .filter((m) => !keluarIds.has(m.id))
      .map((m) => ({
        id: m.id,
        nama: m.nama,
        rombel: m.rombel,
        jk: m.jk,
        nisn: m.nisn,
        nik: m.nik,
        sourceType: 'Mutasi Masuk',
      }));
    return [...fromDapodik, ...fromMasuk];
  }, [students, mutasiMasuk, mutasiKeluar]);

  const value = useMemo<StudentContextValue>(
    () => ({
      user,
      authReady,
      authBusy,
      dataLoading,
      syncingBulk,
      connectionOk,
      workspace,
      students,
      mutasiMasuk,
      mutasiKeluar,
      rombels,
      rombelStats,
      activeStudents,
      toasts,
      showToast,
      dismissToast,
      loginWithGoogle,
      logout,
      addMutasiMasuk,
      deleteMutasiMasuk,
      addMutasiKeluar,
      cancelMutasiKeluar,
      addSingleStudent,
      updateSingleStudent,
      deleteSingleStudent,
      importStudentsFromExcel,
      resetToInitialDataset,
      updateSchoolSettings,
    }),
    [
      user,
      authReady,
      authBusy,
      dataLoading,
      syncingBulk,
      connectionOk,
      workspace,
      students,
      mutasiMasuk,
      mutasiKeluar,
      rombels,
      rombelStats,
      activeStudents,
      toasts,
      showToast,
      dismissToast,
      loginWithGoogle,
      logout,
      addMutasiMasuk,
      deleteMutasiMasuk,
      addMutasiKeluar,
      cancelMutasiKeluar,
      addSingleStudent,
      updateSingleStudent,
      deleteSingleStudent,
      importStudentsFromExcel,
      resetToInitialDataset,
      updateSchoolSettings,
    ]
  );

  return <StudentContext.Provider value={value}>{children}</StudentContext.Provider>;
}

export function useStudents(): StudentContextValue {
  const ctx = useContext(StudentContext);
  if (!ctx) throw new Error('useStudents must be used inside StudentProvider');
  return ctx;
}
