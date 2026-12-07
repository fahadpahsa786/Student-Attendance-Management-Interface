import type { AppUser, AttendanceRecord, ClassInfo, DataService, RegisterInput, Status, Student, StudentInput } from './types';
import { buildSeed, SEED_USERS } from './seed';

const DB_KEY = 'sams_db_v1';
const SESSION_KEY = 'sams_session_v1';

type StoredUser = AppUser & { password: string };

interface LocalDB {
  users: StoredUser[];
  classes: ClassInfo[];
  sections: { id: string; className: string; name: string }[];
  students: Student[];
  attendance: Record<string, AttendanceRecord>;
}

const wait = (ms = 160): Promise<void> => new Promise((r) => setTimeout(r, ms));

function fresh(): LocalDB {
  const seed = buildSeed();
  return {
    users: SEED_USERS.map((u) => ({ ...u })),
    classes: seed.classes,
    sections: seed.classes.flatMap((c) => c.sections.map((s) => ({ id: `${c.id}_${s}`, className: c.name, name: s }))),
    students: seed.students,
    attendance: Object.fromEntries(seed.attendance.map((a) => [a.id, a])),
  };
}

function read(): LocalDB {
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (!raw) {
      const db = fresh();
      localStorage.setItem(DB_KEY, JSON.stringify(db));
      return db;
    }
    return JSON.parse(raw) as LocalDB;
  } catch {
    const db = fresh();
    try { localStorage.setItem(DB_KEY, JSON.stringify(db)); } catch { /* ignore */ }
    return db;
  }
}

function write(db: LocalDB): void {
  localStorage.setItem(DB_KEY, JSON.stringify(db));
}

function publicUser(u: StoredUser): AppUser {
  const { password: _password, ...rest } = u;
  return rest;
}

class LocalService implements DataService {
  mode = 'local' as const;
  private listeners = new Set<(user: AppUser | null) => void>();

  private session(): AppUser | null {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      return raw ? (JSON.parse(raw) as AppUser) : null;
    } catch {
      return null;
    }
  }

  private setSession(u: AppUser | null): void {
    if (u) localStorage.setItem(SESSION_KEY, JSON.stringify(u));
    else localStorage.removeItem(SESSION_KEY);
    this.listeners.forEach((cb) => cb(u));
  }

  private requireAuth(): AppUser {
    const u = this.session();
    if (!u) throw new Error('You must be signed in to perform this action.');
    return u;
  }

  async signIn(email: string, password: string): Promise<AppUser> {
    await wait(450);
    const db = read();
    const u = db.users.find((x) => x.email.toLowerCase() === email.toLowerCase() && x.password === password);
    if (!u) throw new Error('Invalid email or password.');
    const pub = publicUser(u);
    this.setSession(pub);
    return pub;
  }

  async register(input: RegisterInput): Promise<AppUser> {
    await wait(500);
    const db = read();
    if (db.users.some((x) => x.email.toLowerCase() === input.email.toLowerCase())) {
      throw new Error('An account with this email already exists.');
    }
    const user: StoredUser = {
      uid: `u_${Date.now().toString(36)}`,
      email: input.email,
      name: input.name,
      role: 'teacher',
      phone: input.phone,
      department: input.department,
      password: input.password,
    };
    db.users.push(user);
    write(db);
    const pub = publicUser(user);
    this.setSession(pub);
    return pub;
  }

  async signOut(): Promise<void> {
    await wait();
    this.setSession(null);
  }

  onAuthChange(cb: (user: AppUser | null) => void): () => void {
    this.listeners.add(cb);
    cb(this.session());
    return () => { this.listeners.delete(cb); };
  }

  async updateProfile(uid: string, data: Partial<Pick<AppUser, 'name' | 'phone' | 'department'>>): Promise<AppUser> {
    await wait();
    const db = read();
    const u = db.users.find((x) => x.uid === uid);
    if (!u) throw new Error('User not found.');
    Object.assign(u, data);
    write(db);
    const pub = publicUser(u);
    const sess = this.session();
    if (sess && sess.uid === uid) this.setSession(pub);
    return pub;
  }

  async listTeachers(): Promise<AppUser[]> {
    this.requireAuth();
    await wait();
    return read().users.map(publicUser);
  }

  async listClasses(): Promise<ClassInfo[]> {
    this.requireAuth();
    await wait();
    return read().classes;
  }

  async listStudents(): Promise<Student[]> {
    this.requireAuth();
    await wait();
    return read().students;
  }

  async addStudent(input: StudentInput): Promise<Student> {
    this.requireAuth();
    await wait();
    const db = read();
    // FIX: original checked db.users (users have no studentId) — check db.students.
    if (db.students.some((s) => s.studentId === input.studentId)) {
      throw new Error(`Student ID ${input.studentId} already exists.`);
    }
    const student: Student = { ...input, id: `stu-${input.studentId.toLowerCase()}`, createdAt: Date.now() };
    db.students.push(student);
    write(db);
    return student;
  }

  async updateStudent(id: string, input: StudentInput): Promise<Student> {
    this.requireAuth();
    await wait();
    const db = read();
    const idx = db.students.findIndex((s) => s.id === id);
    if (idx === -1) throw new Error('Student not found.');
    const updated: Student = { ...db.students[idx]!, ...input, id };
    db.students[idx] = updated;
    write(db);
    return updated;
  }

  async deleteStudent(id: string): Promise<void> {
    const me = this.requireAuth();
    if (me.role !== 'admin') throw new Error('Only administrators can delete students.');
    await wait();
    const db = read();
    db.students = db.students.filter((s) => s.id !== id);
    write(db);
  }

  async listAttendance(): Promise<AttendanceRecord[]> {
    this.requireAuth();
    await wait();
    return Object.values(read().attendance);
  }

  async saveAttendance(records: AttendanceRecord[]): Promise<void> {
    this.requireAuth();
    await wait();
    const db = read();
    for (const r of records) db.attendance[r.id] = r;
    write(db);
  }

  async updateAttendance(id: string, status: Status, markedBy: string): Promise<AttendanceRecord> {
    this.requireAuth();
    await wait();
    const db = read();
    const rec = db.attendance[id];
    if (!rec) throw new Error('Attendance record not found.');
    rec.status = status;
    rec.markedBy = markedBy;
    rec.updatedAt = Date.now();
    write(db);
    return rec;
  }

  async resetDemo(): Promise<void> {
    await wait();
    const session = this.session();
    const db = fresh();
    if (session) {
      // keep session users if they are not seed users
      const extra = read().users.filter((u) => !SEED_USERS.some((s) => s.uid === u.uid));
      db.users = [...db.users, ...extra];
    }
    write(db);
  }
}

export const localService: DataService = new LocalService();
