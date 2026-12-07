export type Role = 'admin' | 'teacher';
export type Status = 'present' | 'absent';

export interface AppUser {
  uid: string;
  email: string;
  name: string;
  role: Role;
  phone: string;
  department: string;
}

export interface ClassInfo {
  id: string;
  name: string;
  sections: string[];
}

export interface Student {
  id: string;
  studentId: string;
  roll: string;
  name: string;
  className: string;
  section: string;
  email: string;
  phone: string;
  createdAt: number;
}

export type StudentInput = Omit<Student, 'id' | 'createdAt'>;

export interface AttendanceRecord {
  id: string;
  date: string;
  studentDocId: string;
  studentId: string;
  roll: string;
  name: string;
  className: string;
  section: string;
  status: Status;
  note?: string;
  markedBy: string;
  updatedAt: number;
}

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
  department: string;
  phone: string;
}

export interface DataService {
  mode: 'firebase' | 'local';
  signIn(email: string, password: string): Promise<AppUser>;
  register(input: RegisterInput): Promise<AppUser>;
  signOut(): Promise<void>;
  onAuthChange(cb: (user: AppUser | null) => void): () => void;
  updateProfile(uid: string, data: Partial<Pick<AppUser, 'name' | 'phone' | 'department'>>): Promise<AppUser>;
  listTeachers(): Promise<AppUser[]>;
  listClasses(): Promise<ClassInfo[]>;
  listStudents(): Promise<Student[]>;
  addStudent(input: StudentInput): Promise<Student>;
  updateStudent(id: string, input: StudentInput): Promise<Student>;
  deleteStudent(id: string): Promise<void>;
  listAttendance(): Promise<AttendanceRecord[]>;
  saveAttendance(records: AttendanceRecord[]): Promise<void>;
  updateAttendance(id: string, status: Status, markedBy: string): Promise<AttendanceRecord>;
  resetDemo?(): Promise<void>;
}

/** Deterministic id `${date}_${studentDocId}` — guarantees one entry per student per date. */
export const attendanceId = (date: string, studentDocId: string): string => `${date}_${studentDocId}`;
