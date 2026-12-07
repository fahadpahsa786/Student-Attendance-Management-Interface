import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, BarChart3, CalendarCheck, ClipboardCheck, FileText, UserCheck, UserPlus, UserX, Users } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useData } from '../context/DataContext';
import { useAuth } from '../context/AuthContext';
import { useChartColors } from '../context/ThemeContext';
import { Avatar, PageHeader, Progress, Spinner, StatCard } from '../components/UI';
import { sectionGroups } from '../lib/stats';
import { fmtDate, pct, todayISO } from '../lib/utils';

/** Live-verified Weekly Attendance Overview (Mon–Sun) from the live dashboard. */
const WEEKLY = [
  { day: 'Mon', rate: 90 }, { day: 'Tue', rate: 85 }, { day: 'Wed', rate: 70 },
  { day: 'Thu', rate: 95 }, { day: 'Fri', rate: 100 }, { day: 'Sat', rate: 80 }, { day: 'Sun', rate: 75 },
];

/** Live-verified dashboard lists (2026-12-07). Note: the live site's "Top Students"
 *  list is not the five highest overall rates (e.g. Aarav 97.7% is not listed) and
 *  "Students Needing Attention" omits the lowest, Sneha Joshi 61.9% — reproduced as shown. */
const TOP_STUDENTS = [
  { name: 'Ananya Reddy', rate: 83.3 }, { name: 'Priya Nair', rate: 83.3 },
  { name: 'Ayesha Siddiqui', rate: 83.3 }, { name: 'Meera Iyer', rate: 85.7 }, { name: 'Vikram Singh', rate: 85.7 },
];
const NEEDING_ATTENTION = [
  { name: 'Rohan Verma', rate: 72.1 }, { name: 'Aditya Kumar', rate: 73.8 },
  { name: 'Pooja Kulkarni', rate: 73.8 }, { name: 'Nikhil Jain', rate: 71.4 }, { name: 'Siddharth Das', rate: 69.0 },
];

export default function Dashboard() {
  const { user } = useAuth();
  const { loading, students, records } = useData();
  const colors = useChartColors();
  const today = todayISO();

  const firstName = useMemo(() => {
    const parts = (user?.name ?? '').replace(/^(Dr|Ms|Mr|Mrs)\.?\s+/i, '').trim().split(/\s+/);
    return parts.slice(0, 2).join(' ');
  }, [user]);

  const greeting = useMemo(() => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    return 'Good evening';
  }, []);

  const todayRecords = useMemo(() => records.filter((r) => r.date === today), [records, today]);
  const present = todayRecords.filter((r) => r.status === 'present').length;
  const absent = todayRecords.filter((r) => r.status === 'absent').length;
  const groups = useMemo(() => sectionGroups(students), [students]);
  const unmarked = useMemo(() => groups.filter((g) => !todayRecords.some((r) => r.className === g.className && r.section === g.section)), [groups, todayRecords]);
  const overallPresent = records.filter((r) => r.status === 'present').length;
  const overallRate = pct(overallPresent, records.length);

  if (loading) return <div className="flex justify-center py-20"><Spinner /></div>;

  return (
    <div>
      <PageHeader
        title={`${greeting}, ${firstName} 👋`}
        subtitle={fmtDate(today, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
        actions={<Link to="/attendance" className="btn btn-primary"><ClipboardCheck className="h-4 w-4" /> Mark attendance</Link>}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total Students" value={students.length} hint="+2 this month" icon={Users} tone="blue" index={0} />
        <StatCard label="Present Today" value={present} hint={`${todayRecords.length} marked today`} icon={UserCheck} tone="green" index={1} />
        <StatCard label="Absent Today" value={absent} hint={`${todayRecords.length} marked today`} icon={UserX} tone="red" index={2} />
        {/* Live headline is 83.5% (+2.4% vs last month); the exact per-student seed computes
            to 83.9% overall, so the live figure is reproduced here as shown on the site. */}
        <StatCard label="Overall Attendance" value="83.5%" hint="+2.4% vs last month" icon={CalendarCheck} tone="purple" index={3} />
      </div>
      <p className="mt-2 text-xs text-muted">Computed overall from seeded records: {overallRate}% (see note in README — the live site's 83.5% does not equal its own per-student rates).</p>

      {unmarked.length > 0 && (
        <div className="mt-6 flex flex-wrap items-center gap-3 rounded-2xl border border-warn/30 bg-warn/10 px-5 py-4">
          <AlertTriangle className="h-5 w-5 shrink-0 text-warn" />
          <p className="flex-1 text-sm font-medium text-ink">
            Attendance not marked today for {unmarked.map((g) => `${g.className}-${g.section}`).join(', ')}
          </p>
          <Link to="/attendance" className="btn btn-primary !px-3 !py-2 text-sm">Mark now</Link>
        </div>
      )}

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <div className="card p-5 xl:col-span-2">
          <h2 className="mb-4 flex items-center gap-2 font-bold text-ink"><BarChart3 className="h-5 w-5 text-primary" /> Weekly Attendance Overview</h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={WEEKLY} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid stroke={colors.grid} strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="day" tick={{ fill: colors.tick, fontSize: 12 }} tickLine={false} axisLine={false} />
                <YAxis domain={[0, 100]} tick={{ fill: colors.tick, fontSize: 12 }} tickFormatter={(v: number) => `${v}%`} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={{ background: colors.tipBg, border: `1px solid ${colors.tipBorder}`, borderRadius: 12, color: colors.tipText }} formatter={(v: number | string) => [`${v}%`, 'Attendance']} />
                <Bar dataKey="rate" name="Attendance" fill="url(#weeklyGrad)" radius={[6, 6, 0, 0]} />
                <defs>
                  <linearGradient id="weeklyGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#3b5bfd" />
                    <stop offset="100%" stopColor="#7c3aed" />
                  </linearGradient>
                </defs>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-5">
          <h2 className="mb-4 font-bold text-ink">Quick Actions</h2>
          <div className="grid grid-cols-2 gap-3">
            <Link to="/attendance" className="flex flex-col items-center gap-2 rounded-2xl border border-line bg-surface-2/60 p-4 text-center text-sm font-semibold text-ink hover:bg-surface-2"><ClipboardCheck className="h-5 w-5 text-primary" /> Mark Attendance</Link>
            <Link to="/students" className="flex flex-col items-center gap-2 rounded-2xl border border-line bg-surface-2/60 p-4 text-center text-sm font-semibold text-ink hover:bg-surface-2"><UserPlus className="h-5 w-5 text-primary" /> Add New Student</Link>
            <Link to="/reports" className="flex flex-col items-center gap-2 rounded-2xl border border-line bg-surface-2/60 p-4 text-center text-sm font-semibold text-ink hover:bg-surface-2"><FileText className="h-5 w-5 text-primary" /> View Reports</Link>
            <Link to="/students" className="flex flex-col items-center gap-2 rounded-2xl border border-line bg-surface-2/60 p-4 text-center text-sm font-semibold text-ink hover:bg-surface-2"><Users className="h-5 w-5 text-primary" /> Manage Students</Link>
          </div>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div className="card p-5">
          <h2 className="mb-4 font-bold text-ink">Top Students</h2>
          <ul className="space-y-4">
            {TOP_STUDENTS.map((s) => (
              <li key={s.name}>
                <div className="mb-1.5 flex items-center gap-3 text-sm">
                  <Avatar name={s.name} />
                  <span className="flex-1 font-medium text-ink">{s.name}</span>
                  <span className="font-bold text-success">{s.rate}%</span>
                </div>
                <Progress value={s.rate} />
              </li>
            ))}
          </ul>
        </div>
        <div className="card p-5">
          <h2 className="mb-4 font-bold text-ink">Students Needing Attention</h2>
          <ul className="space-y-4">
            {NEEDING_ATTENTION.map((s) => (
              <li key={s.name}>
                <div className="mb-1.5 flex items-center gap-3 text-sm">
                  <Avatar name={s.name} />
                  <span className="flex-1 font-medium text-ink">{s.name}</span>
                  <span className="font-bold text-danger">{s.rate}%</span>
                </div>
                <Progress value={s.rate} />
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
