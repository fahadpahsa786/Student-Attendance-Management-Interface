import { initializeApp, type FirebaseApp } from 'firebase/app';
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut as fbSignOut,
  updateProfile as fbUpdateProfile,
  onAuthStateChanged,
  type User,
} from 'firebase/auth';
import {
  getFirestore,
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  deleteDoc,
  writeBatch,
  type Firestore,
} from 'firebase/firestore';
import type { AppUser, AttendanceRecord, ClassInfo, DataService, RegisterInput, Status, Student, StudentInput } from './types';
import { buildSeed } from './seed';

export function createFirebaseService(): DataService {
  const app: FirebaseApp = initializeApp({
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY as string,
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN as string,
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID as string,
    storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET as string,
    messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID as string,
    appId: import.meta.env.VITE_FIREBASE_APP_ID as string,
  });
  const auth = getAuth(app);
  const db: Firestore = getFirestore(app);

  const profileFor = async (u: User): Promise<AppUser> => {
    const ref = doc(db, 'teachers', u.uid);
    const snap = await getDoc(ref);
    if (snap.exists()) return snap.data() as AppUser;
    const profile: AppUser = {
      uid: u.uid,
      email: u.email ?? '',
      name: u.displayName ?? (u.email ?? '').split('@')[0] ?? 'Teacher',
      role: (u.email ?? '').toLowerCase().startsWith('admin') ? 'admin' : 'teacher',
      phone: '',
      department: '',
    };
    await setDoc(ref, profile);
    return profile;
  };

  const ensureSeed = async (): Promise<void> => {
    try {
      const snap = await getDocs(collection(db, 'students'));
      if (!snap.empty) return;
      const seed = buildSeed();
      const batch = writeBatch(db);
      for (const c of seed.classes) batch.set(doc(db, 'classes', c.id), c);
      for (const c of seed.classes) {
        for (const s of c.sections) {
          batch.set(doc(db, 'sections', `${c.id}_${s}`), { id: `${c.id}_${s}`, className: c.name, name: s });
        }
      }
      for (const s of seed.students) batch.set(doc(db, 'students', s.id), s);
      await batch.commit();
      for (let i = 0; i < seed.attendance.length; i += 450) {
        const b = writeBatch(db);
        for (const a of seed.attendance.slice(i, i + 450)) b.set(doc(db, 'attendance', a.id), a);
        await b.commit();
      }
    } catch {
      /* best-effort seeding */
    }
  };

  const service: DataService = {
    mode: 'firebase',
    async signIn(email, password) {
      try {
        const cred = await signInWithEmailAndPassword(auth, email, password);
        return profileFor(cred.user);
      } catch (e) {
        const code = (e as { code?: string }).code ?? '';
        if (code.includes('invalid-credential') || code.includes('user-not-found') || code.includes('wrong-password')) {
          throw new Error('Invalid email or password.');
        }
        throw e;
      }
    },
    async register(input: RegisterInput) {
      try {
        const cred = await createUserWithEmailAndPassword(auth, input.email, input.password);
        await fbUpdateProfile(cred.user, { displayName: input.name });
        const profile: AppUser = { uid: cred.user.uid, email: input.email, name: input.name, role: 'teacher', phone: input.phone, department: input.department };
        await setDoc(doc(db, 'teachers', cred.user.uid), profile);
        return profile;
      } catch (e) {
        const code = (e as { code?: string }).code ?? '';
        if (code.includes('email-already-in-use')) throw new Error('An account with this email already exists.');
        if (code.includes('weak-password')) throw new Error('Password is too weak (min 6 characters).');
        if (code.includes('invalid-email')) throw new Error('Enter a valid email address.');
        throw e;
      }
    },
    async signOut() {
      await fbSignOut(auth);
    },
    onAuthChange(cb) {
      return onAuthStateChanged(auth, async (u) => {
        if (!u) { cb(null); return; }
        try { await ensureSeed(); } catch { /* best-effort */ }
        cb(await profileFor(u));
      });
    },
    async updateProfile(uid, data) {
      const ref = doc(db, 'teachers', uid);
      const snap = await getDoc(ref);
      if (!snap.exists()) throw new Error('User not found.');
      const updated = { ...(snap.data() as AppUser), ...data };
      await setDoc(ref, updated, { merge: true });
      return updated;
    },
    async listTeachers() {
      const snap = await getDocs(collection(db, 'teachers'));
      return snap.docs.map((d) => d.data() as AppUser);
    },
    async listClasses() {
      const snap = await getDocs(collection(db, 'classes'));
      return snap.docs.map((d) => d.data() as ClassInfo);
    },
    async listStudents() {
      const snap = await getDocs(collection(db, 'students'));
      return snap.docs.map((d) => d.data() as Student);
    },
    async addStudent(input: StudentInput) {
      const snap = await getDocs(collection(db, 'students'));
      if (snap.docs.some((d) => (d.data() as Student).studentId === input.studentId)) {
        throw new Error(`Student ID ${input.studentId} already exists.`);
      }
      const student: Student = { ...input, id: `stu-${input.studentId.toLowerCase()}`, createdAt: Date.now() };
      await setDoc(doc(db, 'students', student.id), student);
      return student;
    },
    async updateStudent(id, input: StudentInput) {
      const ref = doc(db, 'students', id);
      const snap = await getDoc(ref);
      if (!snap.exists()) throw new Error('Student not found.');
      const updated: Student = { ...(snap.data() as Student), ...input, id };
      await setDoc(ref, updated);
      return updated;
    },
    async deleteStudent(id) {
      await deleteDoc(doc(db, 'students', id));
    },
    async listAttendance() {
      const snap = await getDocs(collection(db, 'attendance'));
      return snap.docs.map((d) => d.data() as AttendanceRecord);
    },
    async saveAttendance(records: AttendanceRecord[]) {
      for (let i = 0; i < records.length; i += 450) {
        const batch = writeBatch(db);
        for (const r of records.slice(i, i + 450)) batch.set(doc(db, 'attendance', r.id), r);
        await batch.commit();
      }
    },
    async updateAttendance(id, status: Status, markedBy: string) {
      const ref = doc(db, 'attendance', id);
      const snap = await getDoc(ref);
      if (!snap.exists()) throw new Error('Attendance record not found.');
      const updated = { ...(snap.data() as AttendanceRecord), status, markedBy, updatedAt: Date.now() };
      await setDoc(ref, updated, { merge: true });
      return updated;
    },
  };
  return service;
}
