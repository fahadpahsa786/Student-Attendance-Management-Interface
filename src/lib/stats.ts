import type { AttendanceRecord, Student } from './types';
import { fmtDate, pct, toISO, weekStart } from './utils';

export interface SectionGroup {
  className: string;
  section: string;
  count: number;
}

export function sectionGroups(students: Student[]): SectionGroup[] {
  const map = new Map<string, SectionGroup>();
  for (const s of students) {
    const key = `${s.className}|${s.section}`;
    const g = map.get(key) ?? { className: s.className, section: s.section, count: 0 };
    g.count += 1;
    map.set(key, g);
  }
  return [...map.values()].sort((a, b) => {
    const n = parseInt(a.className.replace(/\D/g, ''), 10) - parseInt(b.className.replace(/\D/g, ''), 10);
    return n || a.section.localeCompare(b.section);
  });
}

export interface SeriesPoint {
  label: string;
  key: string;
  present: number;
  absent: number;
  rate: number;
}

function group(records: AttendanceRecord[], keyFn: (r: AttendanceRecord) => string, labelFn: (k: string) => string): SeriesPoint[] {
  const map = new Map<string, { present: number; absent: number }>();
  for (const r of records) {
    const k = keyFn(r);
    const e = map.get(k) ?? { present: 0, absent: 0 };
    if (r.status === 'present') e.present += 1;
    else e.absent += 1;
    map.set(k, e);
  }
  return [...map.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([key, v]) => ({ label: labelFn(key), key, present: v.present, absent: v.absent, rate: pct(v.present, v.present + v.absent) }));
}

export function dailySeries(records: AttendanceRecord[], n: number): SeriesPoint[] {
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - (n - 1));
  const from = toISO(cutoff);
  return group(records.filter((r) => r.date >= from), (r) => r.date, (k) => fmtDate(k, { day: '2-digit', month: 'short' }));
}

export function weeklySeries(records: AttendanceRecord[], n: number): SeriesPoint[] {
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - n * 7);
  const from = toISO(cutoff);
  return group(records.filter((r) => r.date >= from), (r) => weekStart(r.date), (k) => `Wk ${fmtDate(k, { day: '2-digit', month: 'short' })}`);
}

export interface StudentSummary {
  present: number;
  absent: number;
  total: number;
  rate: number;
}

export const emptySummary: StudentSummary = { present: 0, absent: 0, total: 0, rate: 0 };

export function summaryByStudent(records: AttendanceRecord[]): Map<string, StudentSummary> {
  const map = new Map<string, StudentSummary>();
  for (const r of records) {
    const s = map.get(r.studentDocId) ?? { ...emptySummary };
    if (r.status === 'present') s.present += 1;
    else s.absent += 1;
    s.total += 1;
    s.rate = pct(s.present, s.total);
    map.set(r.studentDocId, s);
  }
  return map;
}
