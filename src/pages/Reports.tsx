import { useMemo, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { AlertTriangle, Download, FileSpreadsheet, Printer } from 'lucide-react';
import { useData } from '../context/DataContext';
import { useChartColors } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { Avatar, PageHeader, Progress, Spinner } from '../components/UI';
import { dailySeries, summaryByStudent } from '../lib/stats';
import { exportCSV, exportExcel, fmtDate, pct, pctText, todayISO, toISO } from '../lib/utils';

type Tab = 'individual' | 'monthly' | 'daily';

export default function Reports() {
  const { loading, students, records, classes } = useData();
  const colors = useChartColors();
  const { push } = useToast();
  const [tab, setTab] = useState<Tab>('individual');
  const [studentId, setStudentId] = useState('STU1002');
  const [month, setMonth] = useState('2026-12');

  const student = useMemo(() => students.find((s) => s.studentId === studentId) ?? students[0], [students, studentId]);
  const summaries = useMemo(() => summaryByStudent(records), [records]);

  // Individual: the selected student's records, last 14 days in the table (24 Nov–07 Dec 2026 live).
  const individual = useMemo(() => {
    if (!student) return { present: 0, absent: 0, total: 0, rate: 0, rows: [] as typeof records };
    const rs = records.filter((r) => r.studentDocId === student.id);
    const sum = summaries.get(student.id) ?? { present: 0, absent: 0, total: 0, rate: 0 };
    const cutoff = new Date(todayISO());
    cutoff.setDate(cutoff.getDate() - 13);
    const rows = rs.filter((r) => r.date >= toISO(cutoff)).sort((a, b) => b.date.localeCompare(a.date));
    return { ...sum, rows };
  }, [student, records, summaries]);

  const trend = useMemo(() => dailySeries(records.filter((r) => !student || r.studentDocId === student.id), 14), [records, student]);

  // Monthly: records in the selected month (Dec 2026 = 5 weekdays: 1, 2, 3, 4, 7).
  const monthlyRows = useMemo(() => students.map((s) => {
    const rs = records.filter((r) => r.studentDocId === s.id && r.date.startsWith(month));
    const p = rs.filter((r) => r.status === 'present').length;
    return { student: s, present: p, absent: rs.length - p, total: rs.length, rate: pct(p, rs.length) };
  }).sort((a, b) => a.rate - b.rate), [students, records, month]);

  // Daily: last 14 days, one row per date with totals across all students.
  const dailyRows = useMemo(() => {
    const cutoff = new Date(todayISO());
    cutoff.setDate(cutoff.getDate() - 13);
    const from = toISO(cutoff);
    const map = new Map<string, { present: number; absent: number }>();
    for (const r of records.filter((x) => x.date >= from)) {
      const e = map.get(r.date) ?? { present: 0, absent: 0 };
      if (r.status === 'present') e.present += 1; else e.absent += 1;
      map.set(r.date, e);
    }
    return [...map.entries()].sort((a, b) => b[0].localeCompare(a[0])).map(([date, v]) => ({ date, ...v, total: v.present + v.absent, rate: pct(v.present, v.present + v.absent) }));
  }, [records]);

  const low = useMemo(() => monthlyRows.filter((r) => r.total > 0 && r.rate < 75), [monthlyRows]);

  const exportRows = useMemo(() => {
    if (tab === 'individual') return individual.rows.map((r) => [r.date, r.studentId, r.roll, r.name, `${r.className}-${r.section}`, r.status, r.note ?? '']);
    if (tab === 'monthly') return monthlyRows.map(({ student: s, present, absent, total, rate }) => [s.studentId, s.roll, s.name, `${s.className}-${s.section}`, present, absent, total, rate]);
    return dailyRows.map((d) => [d.date, d.present, d.absent, d.total, d.rate]);
  }, [tab, individual, monthlyRows, dailyRows]);
  const exportHeaders = tab === 'individual'
    ? ['Date', 'Student ID', 'Roll No', 'Name', 'Class', 'Status', 'Note']
    : tab === 'monthly'
      ? ['Student ID', 'Roll No', 'Name', 'Class', 'Present', 'Absent', 'Total', 'Attendance %']
      : ['Date', 'Present', 'Absent', 'Total', 'Attendance %'];

  const exportPDF = () => {
    const win = window.open('', '_blank', 'width=900,height=700');
    if (!win) { push('Could not open the print window.', 'error'); return; }
    win.document.write(`<html><head><title>Attendance Report — ${tab}</title><style>body{font-family:sans-serif;padding:24px}table{border-collapse:collapse;width:100%}th,td{border:1px solid #ccc;padding:6px 8px;text-align:left;font-size:13px}th{background:#3b5bfd;color:#fff}</style></head><body><h1>Student Attendance Management System</h1><h2>${tab === 'individual' ? `Individual Report — ${student?.name ?? ''}` : tab === 'monthly' ? `Monthly Report — ${month}` : 'Daily Report'}</h2><table><thead><tr>${exportHeaders.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${exportRows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table><p>Designed &amp; Developed By MD IQBAL PASHA | Roll No: 160923733141</p></body></html>`);
    win.document.close();
    win.focus();
    win.print();
  };

  if (loading) return <div className="flex justify-center py-20"><Spinner /></div>;

  return (
    <div>
      <PageHeader
        title="Reports"
        subtitle="Individual, monthly and daily attendance reports"
        actions={
          <>
            <button type="button" className="btn btn-ghost" onClick={exportPDF}><Printer className="h-4 w-4" /> Export PDF</button>
            <button type="button" className="btn btn-ghost" onClick={() => { exportCSV(`attendance-report-${tab}-${todayISO()}`, exportHeaders, exportRows); push('CSV exported.'); }}><Download className="h-4 w-4" /> Export CSV</button>
            <button type="button" className="btn btn-primary" onClick={() => { exportExcel(`attendance-report-${tab}-${todayISO()}`, exportHeaders, exportRows); push('Excel exported.'); }}><FileSpreadsheet className="h-4 w-4" /> Export Excel</button>
          </>
        }
      />

      <div className="mb-6 flex flex-wrap items-center gap-3">
        <div className="flex gap-1 rounded-xl bg-surface-2 p-1">
          {(['individual', 'monthly', 'daily'] as const).map((t) => (
            <button key={t} type="button" onClick={() => setTab(t)} className={t === tab ? 'rounded-lg bg-surface px-4 py-2 text-sm font-semibold text-ink shadow' : 'rounded-lg px-4 py-2 text-sm font-semibold text-muted capitalize'}>{t}</button>
          ))}
        </div>
        {tab === 'individual' && (
          <select className="input w-64" value={studentId} onChange={(e) => setStudentId(e.target.value)}>
            {students.map((s) => <option key={s.id} value={s.studentId}>{s.name} — {s.studentId}</option>)}
          </select>
        )}
        {tab === 'monthly' && (
          <input type="month" className="input w-48" value={month} onChange={(e) => setMonth(e.target.value)} />
        )}
      </div>

      {tab === 'individual' && student && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="card p-5"><p className="text-sm text-muted">Present</p><p className="mt-1 text-3xl font-bold text-success">{individual.present}</p></div>
            <div className="card p-5"><p className="text-sm text-muted">Absent</p><p className="mt-1 text-3xl font-bold text-danger">{individual.absent}</p></div>
            <div className="card p-5"><p className="text-sm text-muted">Late</p><p className="mt-1 text-3xl font-bold text-ink">0</p></div>
            <div className="card p-5"><p className="text-sm text-muted">Attendance %</p><p className={`mt-1 text-3xl font-bold ${pctText(individual.rate)}`}>{individual.rate}%</p></div>
          </div>
          <div className="card mt-6 p-5">
            <h2 className="mb-4 font-bold text-ink">Monthly Attendance Trend — {student.name}</h2>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={trend} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <CartesianGrid stroke={colors.grid} strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="label" tick={{ fill: colors.tick, fontSize: 12 }} tickLine={false} axisLine={false} />
                  <YAxis tick={{ fill: colors.tick, fontSize: 12 }} tickLine={false} axisLine={false} allowDecimals={false} />
                  <Tooltip contentStyle={{ background: colors.tipBg, border: `1px solid ${colors.tipBorder}`, borderRadius: 12, color: colors.tipText }} />
                  <Legend />
                  <Bar dataKey="present" name="Present" fill="#3b5bfd" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="absent" name="Absent" fill="#fb7185" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
          <div className="card mt-6 overflow-hidden">
            <div className="px-5 py-4"><h2 className="font-bold text-ink">Last 14 days — {student.name}</h2></div>
            <div className="overflow-x-auto scrollbar-thin">
              <table className="w-full min-w-[640px]">
                <thead className="border-y border-line bg-surface-2/60"><tr><th className="th">Date</th><th className="th">Class</th><th className="th">Status</th><th className="th">Note</th></tr></thead>
                <tbody>
                  {individual.rows.map((r) => (
                    <tr key={r.id} className="border-b border-line last:border-0">
                      <td className="td">{fmtDate(r.date)}</td>
                      <td className="td">{r.className}-{r.section}</td>
                      <td className="td font-medium">{r.status === 'present' ? 'Present' : 'Absent'}</td>
                      <td className="td">{r.note ?? '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {tab === 'monthly' && (
        <>
          {low.length > 0 && (
            <div className="mb-6 flex items-start gap-3 rounded-2xl border border-danger/30 bg-danger/10 px-5 py-4">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-danger" />
              <p className="text-sm font-medium text-ink">{low.length} student{low.length === 1 ? '' : 's'} below 75% in {month}: {low.map((r) => r.student.name).join(', ')}</p>
            </div>
          )}
          <div className="card overflow-hidden">
            <div className="overflow-x-auto scrollbar-thin">
              <table className="w-full min-w-[760px]">
                <thead className="border-y border-line bg-surface-2/60"><tr><th className="th">Student</th><th className="th">Roll No</th><th className="th">Present</th><th className="th">Absent</th><th className="th">Total</th><th className="th">Rate</th><th className="th">Status</th><th className="th">Progress</th></tr></thead>
                <tbody>
                  {monthlyRows.map(({ student: s, present, absent, total, rate }) => (
                    <tr key={s.id} className="border-b border-line last:border-0">
                      <td className="td"><span className="flex items-center gap-3"><Avatar name={s.name} /> {s.name}</span></td>
                      <td className="td">{s.roll}</td>
                      <td className="td">{present}</td>
                      <td className="td">{absent}</td>
                      <td className="td">{total}</td>
                      <td className={`td font-bold ${pctText(rate)}`}>{rate}%</td>
                      <td className="td">{rate >= 90 ? 'Excellent' : rate >= 75 ? 'Good' : 'Needs Attention'}</td>
                      <td className="td w-40"><Progress value={rate} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <p className="mt-3 text-xs text-muted">Classes: {classes.map((c) => c.name).join(', ')} · Month {month} has {monthlyRows[0]?.total ?? 0} marked days per student.</p>
        </>
      )}

      {tab === 'daily' && (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto scrollbar-thin">
            <table className="w-full min-w-[640px]">
              <thead className="border-y border-line bg-surface-2/60"><tr><th className="th">Date</th><th className="th">Present</th><th className="th">Absent</th><th className="th">Total</th><th className="th">Attendance %</th><th className="th">Progress</th></tr></thead>
              <tbody>
                {dailyRows.map((d) => (
                  <tr key={d.date} className="border-b border-line last:border-0">
                    <td className="td">{fmtDate(d.date)}</td>
                    <td className="td">{d.present}</td>
                    <td className="td">{d.absent}</td>
                    <td className="td">{d.total}</td>
                    <td className={`td font-bold ${pctText(d.rate)}`}>{d.rate}%</td>
                    <td className="td w-40"><Progress value={d.rate} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="px-5 py-3 text-xs text-muted">Daily totals count only marked records — on {fmtDate(todayISO())} only Class 10 is marked (8 students), as on the live site, so that day's total is 8, not 24.</p>
        </div>
      )}
    </div>
  );
}
