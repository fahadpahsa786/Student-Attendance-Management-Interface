import type { AppUser, AttendanceRecord, ClassInfo, Student } from './types';
import { attendanceId } from './types';
import { toISO } from './utils';

export const NAMES: string[] = [
  'Aarav Sharma', 'Ananya Reddy', 'Mohammed Faizan', 'Priya Nair',
  'Rohan Verma', 'Sana Fatima', 'Karthik Rao', 'Ishita Gupta',
  'Arjun Patel', 'Zoya Khan', 'Vikram Singh', 'Meera Iyer',
  'Aditya Kumar', 'Fatima Begum', 'Rahul Mehta', 'Sneha Joshi',
  'Imran Ali', 'Divya Menon', 'Siddharth Das', 'Ayesha Siddiqui',
  'Nikhil Jain', 'Pooja Kulkarni', 'Yusuf Ahmed', 'Lakshmi Prasad',
];

/** Live-verified overall attendance % per student (2026-12-07, sb-2lwarbla3znu.vercel.run).
 *  Class 10 totals are out of 43 weekdays (today included); Class 11/12 out of 42
 *  (today only Class 10 is marked). round(rate * totalDays) gives the exact
 *  present-day counts, e.g. Aarav 42/43 = 97.7%, Sneha 26/42 = 61.9%. */
export const LIVE_RATES: number[] = [
  97.7, 83.7, 88.4, 83.7, 72.1, 90.7, 81.4, 97.7,
  78.6, 78.6, 85.7, 85.7, 73.8, 97.6, 97.6, 61.9,
  88.1, 78.6, 69.0, 83.3, 71.4, 73.8, 95.2, 97.6,
];

/** Live-verified status on 2026-12-07 (Class 10 only): 6 present, 2 absent. */
export const TODAY_STATUS: Record<string, { status: 'present' | 'absent'; note: string }> = {
  'Aarav Sharma': { status: 'present', note: 'On time' },
  'Ananya Reddy': { status: 'present', note: 'On time' },
  'Mohammed Faizan': { status: 'absent', note: 'Sick leave' },
  'Priya Nair': { status: 'present', note: 'On time' },
  'Rohan Verma': { status: 'absent', note: 'Family function' },
  'Sana Fatima': { status: 'present', note: 'On time' },
  'Karthik Rao': { status: 'present', note: 'On time' },
  'Ishita Gupta': { status: 'present', note: 'On time' },
};

export const SEED_CLASSES: ClassInfo[] = [
  { id: 'class-10', name: 'Class 10', sections: ['A', 'B'] },
  { id: 'class-11', name: 'Class 11', sections: ['A', 'B'] },
  { id: 'class-12', name: 'Class 12', sections: ['A', 'B'] },
];

export const SEED_USERS: Array<AppUser & { password: string }> = [
  { uid: 'u-admin', email: 'admin@school.edu', password: 'admin123', name: 'Dr. Rajesh Kumar', role: 'admin', phone: '9876543210', department: 'Computer Science' },
  { uid: 'u-teacher', email: 'teacher@school.edu', password: 'teacher123', name: 'Ms. Sarah Thomas', role: 'teacher', phone: '9876505678', department: 'Computer Science' },
];

export interface SeedData {
  classes: ClassInfo[];
  students: Student[];
  attendance: AttendanceRecord[];
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function buildSeed(): SeedData {
  const rng = mulberry32(160923733);
  const students: Student[] = NAMES.map((name, i) => {
    const classIdx = Math.floor(i / 8);
    const cls = SEED_CLASSES[classIdx]!;
    const section = i % 8 < 4 ? 'A' : 'B';
    const rollNum = (i % 4) + 1;
    const num = 1001 + i;
    const first = name.split(' ')[0]!.toLowerCase();
    return {
      id: `stu-${num}`,
      studentId: `STU${num}`,
      roll: `${cls.name.replace('Class ', '')}${section}0${rollNum}`,
      name,
      className: cls.name,
      section,
      email: `${first}.${num}@student.edu`,
      phone: name === 'Aarav Sharma' ? '9839742762' : `98${String(10000000 + Math.floor(rng() * 89999999))}`,
      createdAt: Date.now() - Math.floor(rng() * 60) * 86400000,
    };
  });

  // Weekday dates for the last 60 days + today (43 weekdays; 42 excluding today).
  const today = new Date();
  const dates: string[] = [];
  for (let back = 60; back >= 0; back--) {
    const d = new Date(today);
    d.setDate(d.getDate() - back);
    const dow = d.getDay();
    if (dow === 0 || dow === 6) continue;
    dates.push(toISO(d));
  }
  const todayStr = toISO(today);

  const attendance: AttendanceRecord[] = [];
  for (let i = 0; i < students.length; i++) {
    const s = students[i]!;
    // Today: only Class 10 is marked so the "unmarked attendance" warning can be demonstrated.
    const days = s.className === 'Class 10' ? dates : dates.filter((d) => d !== todayStr);
    const presentCount = Math.round((LIVE_RATES[i]! / 100) * days.length);
    // Deterministic shuffle of present/absent over the student's days.
    const flags: boolean[] = [...Array(presentCount).fill(true), ...Array(days.length - presentCount).fill(false)];
    const srng = mulberry32(160923733 + i * 7919);
    for (let j = flags.length - 1; j > 0; j--) {
      const k = Math.floor(srng() * (j + 1));
      [flags[j], flags[k]] = [flags[k]!, flags[j]!];
    }
    // Force today's status to the live-verified one for Class 10.
    if (s.className === 'Class 10') {
      const want = TODAY_STATUS[s.name]?.status === 'absent' ? false : true;
      const last = flags.length - 1;
      if (flags[last] !== want) {
        const swapIdx = flags.findIndex((f, idx) => idx !== last && f === want);
        if (swapIdx !== -1) { flags[last] = want; flags[swapIdx] = !want; }
      }
    }
    days.forEach((date, di) => {
      const isPresent = flags[di]!;
      const isToday = date === todayStr;
      attendance.push({
        id: attendanceId(date, s.id),
        date,
        studentDocId: s.id,
        studentId: s.studentId,
        roll: s.roll,
        name: s.name,
        className: s.className,
        section: s.section,
        status: isPresent ? 'present' : 'absent',
        note: isToday ? TODAY_STATUS[s.name]?.note ?? (isPresent ? 'On time' : '') : isPresent ? 'On time' : '',
        markedBy: 'Ms. Sarah Thomas',
        updatedAt: new Date(date).getTime(),
      });
    });
  }
  return { classes: SEED_CLASSES, students, attendance };
}
