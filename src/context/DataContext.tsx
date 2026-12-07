import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { AppUser, AttendanceRecord, ClassInfo, Status, Student, StudentInput } from '../lib/types';
import { useAuth } from './AuthContext';

function byRoll(a: Student, b: Student): number {
  const num = (s: Student) => parseInt(s.className.replace(/\D/g, ''), 10) || 0;
  return num(a) - num(b) || a.section.localeCompare(b.section) || (parseInt(a.roll.replace(/\D/g, ''), 10) || 0) - (parseInt(b.roll.replace(/\D/g, ''), 10) || 0) || a.roll.localeCompare(b.roll);
}

interface DataCtx {
  loading: boolean;
  students: Student[];
  records: AttendanceRecord[];
  classes: ClassInfo[];
  teachers: AppUser[];
  reload(): Promise<void>;
  addStudent(input: StudentInput): Promise<void>;
  updateStudent(id: string, input: StudentInput): Promise<void>;
  deleteStudent(id: string): Promise<void>;
  saveAttendance(records: AttendanceRecord[]): Promise<void>;
  updateAttendance(id: string, status: Status): Promise<void>;
  resetDemo(): Promise<void>;
}

const Ctx = createContext<DataCtx | null>(null);

export function DataProvider({ children }: { children: ReactNode }) {
  const { user, service } = useAuth();
  const [loading, setLoading] = useState(true);
  const [students, setStudents] = useState<Student[]>([]);
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [classes, setClasses] = useState<ClassInfo[]>([]);
  const [teachers, setTeachers] = useState<AppUser[]>([]);

  const reload = useCallback(async () => {
    if (!service || !user) return;
    setLoading(true);
    try {
      const [s, r, c, t] = await Promise.all([service.listStudents(), service.listAttendance(), service.listClasses(), service.listTeachers()]);
      setStudents([...s].sort(byRoll));
      setRecords(r);
      setClasses([...c].sort((a, b) => a.name.localeCompare(b.name)));
      setTeachers(t);
    } finally {
      setLoading(false);
    }
  }, [service, user]);

  useEffect(() => {
    if (!service || !user) { setLoading(false); return; }
    void reload();
  }, [service, user, reload]);

  const addStudent = async (input: StudentInput) => {
    if (!service) return;
    const s = await service.addStudent(input);
    setStudents((prev) => [...prev, s].sort(byRoll));
  };
  const updateStudent = async (id: string, input: StudentInput) => {
    if (!service) return;
    const s = await service.updateStudent(id, input);
    setStudents((prev) => prev.map((x) => (x.id === id ? s : x)).sort(byRoll));
  };
  const deleteStudent = async (id: string) => {
    if (!service) return;
    await service.deleteStudent(id);
    setStudents((prev) => prev.filter((x) => x.id !== id));
  };
  const saveAttendance = async (recs: AttendanceRecord[]) => {
    if (!service) return;
    await service.saveAttendance(recs);
    setRecords((prev) => {
      const map = new Map(prev.map((r) => [r.id, r]));
      for (const r of recs) map.set(r.id, r);
      return [...map.values()];
    });
  };
  const updateAttendance = async (id: string, status: Status) => {
    if (!service || !user) return;
    const updated = await service.updateAttendance(id, status, user.name);
    setRecords((prev) => prev.map((r) => (r.id === id ? updated : r)));
  };
  const resetDemo = async () => {
    if (!service?.resetDemo) return;
    await service.resetDemo();
    await reload();
  };

  const value = useMemo(() => ({ loading, students, records, classes, teachers, reload, addStudent, updateStudent, deleteStudent, saveAttendance, updateAttendance, resetDemo }), [loading, students, records, classes, teachers, reload]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useData(): DataCtx {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useData must be used inside DataProvider');
  return ctx;
}
