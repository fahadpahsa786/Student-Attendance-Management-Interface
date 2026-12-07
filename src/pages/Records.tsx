import { useMemo, useState } from 'react';
import { Download, FileSpreadsheet, Search } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { useToast } from '../context/ToastContext';
import { Avatar, Empty, PageHeader, Spinner, StatusBadge } from '../components/UI';
import { exportCSV, exportExcel, fmtDate, todayISO } from '../lib/utils';
import type { Status } from '../lib/types';

export default function Records() {
  const { user } = useAuth();
  const { loading, records, classes, students, updateAttendance } = useData();
  const { push } = useToast();
  const [classFilter, setClassFilter] = useState('All');
  const [date, setDate] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | Status>('all');
  const [query, setQuery] = useState('');


  const filtered = useMemo(() => records.filter((r) => {
    const q = query.trim().toLowerCase();
    return (classFilter === 'All' || r.className === classFilter)
      && (!date || r.date === date)
      && (statusFilter === 'all' || r.status === statusFilter)
      && (!q || r.name.toLowerCase().includes(q) || r.roll.toLowerCase().includes(q) || r.studentId.toLowerCase().includes(q));
  }).sort((a, b) => b.date.localeCompare(a.date) || a.roll.localeCompare(b.roll)), [records, classFilter, date, statusFilter, query]);

  const rows = filtered.map((r) => [r.date, r.studentId, r.roll, r.name, `${r.className}-${r.section}`, r.status, r.markedBy]);
  const headers = ['Date', 'Student ID', 'Roll No', 'Name', 'Class', 'Status', 'Marked By'];

  const changeStatus = async (id: string, status: Status) => {
    try { await updateAttendance(id, status); push('Attendance updated.'); }
    catch (err) { push(err instanceof Error ? err.message : 'Could not update attendance.', 'error'); }
  };

  if (loading) return <div className="flex justify-center py-20"><Spinner /></div>;

  return (
    <div>
      <PageHeader
        title="Attendance Records"
        subtitle={`${filtered.length} records found`}
        actions={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => { exportCSV(`attendance-records-${todayISO()}`, headers, rows); push('CSV exported.'); }}><Download className="h-4 w-4" /> Export CSV</button>
            <button type="button" className="btn btn-primary" onClick={() => { exportExcel(`attendance-records-${todayISO()}`, headers, rows); push('Excel exported.'); }}><FileSpreadsheet className="h-4 w-4" /> Export Excel</button>
          </>
        }
      />
      <div className="card mb-6 flex flex-wrap gap-3 p-4">
        <div className="relative min-w-[200px] flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input className="input !pl-9" placeholder="Search by name, roll or student ID…" value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
        <select className="input w-40" value={classFilter} onChange={(e) => setClassFilter(e.target.value)}>
          <option value="All">All classes</option>
          {classes.map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}
        </select>
        <select className="input w-36" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as 'all' | Status)}>
          <option value="all">All statuses</option>
          <option value="present">Present</option>
          <option value="absent">Absent</option>
        </select>
        <input type="date" className="input w-44" value={date} onChange={(e) => setDate(e.target.value)} />
        {date && <button type="button" className="btn btn-ghost" onClick={() => setDate('')}>Clear date</button>}
      </div>
      {filtered.length === 0 ? (
        <div className="card"><Empty icon={FileSpreadsheet} title="No records found" text="Try different filters, or mark attendance first." /></div>
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto scrollbar-thin">
            <table className="w-full min-w-[880px]">
              <thead className="border-b border-line bg-surface-2/60"><tr><th className="th">Student</th><th className="th">Roll No</th><th className="th">Class</th><th className="th">Date</th><th className="th">Marked By</th><th className="th">Note</th><th className="th">Status</th></tr></thead>
              <tbody>
                {filtered.map((r) => (
                  <tr key={r.id} className="border-b border-line last:border-0">
                    <td className="td"><span className="flex items-center gap-3"><Avatar name={r.name} /> {r.name}</span></td>
                    <td className="td">{r.roll}</td>
                    <td className="td">{r.className}-{r.section}</td>
                    <td className="td">{fmtDate(r.date)}</td>
                    <td className="td">{r.markedBy}</td>
                    <td className="td">{r.note ?? '—'}</td>
                    <td className="td">
                      <select className="input !w-auto !py-1.5 text-xs" value={r.status} onChange={(e) => void changeStatus(r.id, e.target.value as Status)} aria-label={`Status for ${r.name}`}>
                        <option value="present">Present</option>
                        <option value="absent">Absent</option>
                      </select>
                      <span className="ml-2 hidden"><StatusBadge status={r.status} /></span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="px-5 py-3 text-xs text-muted">Signed in as {user?.name} ({user?.role}). Change a status above to correct a record — {students.length} students on roll.</p>
        </div>
      )}
    </div>
  );
}
