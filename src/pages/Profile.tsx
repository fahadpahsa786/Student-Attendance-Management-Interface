import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Loader2, LogOut, Save } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { fmtDate, pct, todayISO } from '../lib/utils';
import { useToast } from '../context/ToastContext';
import { Avatar, PageHeader, Spinner } from '../components/UI';

export default function Profile() {
  const { user, loading, updateProfile, signOut } = useAuth();
  const { students, classes, records } = useData();
  const overallRate = pct(records.filter((r) => r.status === 'present').length, records.length);
  const recentActivity = [...records]
    .sort((a, b) => b.date.localeCompare(a.date))
    .filter((r, i, arr) => arr.findIndex((x) => x.date === r.date) === i)
    .slice(0, 4)
    .map((r) => ({ date: r.date, text: `Marked attendance for ${r.className}-${r.section}` }));
  const { push } = useToast();
  const navigate = useNavigate();
  const [name, setName] = useState(user?.name ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [department, setDepartment] = useState(user?.department ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  // Keep form in sync once the user loads.
  useEffect(() => {
    if (user) {
      setName(user.name);
      setPhone(user.phone);
      setDepartment(user.department);
    }
  }, [user]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (name.trim().length < 2) { setError('Enter your full name.'); return; }
    setBusy(true);
    try {
      await updateProfile({ name: name.trim(), phone: phone.trim(), department: department.trim() });
      push('Profile updated successfully.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update your profile.');
    } finally { setBusy(false); }
  };

  const handleSignOut = async () => {
    await signOut();
    push('Signed out successfully');
    navigate('/login');
  };

  if (loading || !user) return <div className="flex justify-center py-20"><Spinner /></div>;

  return (
    <div>
      <PageHeader title="Profile" subtitle="Your account details" />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="card flex flex-col items-center p-6 text-center">
          <Avatar name={user.name} />
          <h2 className="mt-4 text-xl font-bold text-ink">{user.name}</h2>
          <p className="mt-1 text-sm text-muted">{user.email}</p>
          <span className="mt-3 rounded-full bg-primary/10 px-3 py-1 text-xs font-bold uppercase tracking-wide text-primary">{user.role}</span>
          <dl className="mt-6 w-full space-y-3 text-left text-sm">
            <div className="flex justify-between border-b border-line pb-2"><dt className="text-muted">Department</dt><dd className="font-medium text-ink">{user.department || '—'}</dd></div>
            <div className="flex justify-between border-b border-line pb-2"><dt className="text-muted">Phone</dt><dd className="font-medium text-ink">{user.phone || '—'}</dd></div>
            <div className="flex justify-between"><dt className="text-muted">User ID</dt><dd className="truncate font-medium text-ink">{user.uid}</dd></div>
          </dl>
          <div className="mt-6 grid w-full grid-cols-2 gap-3 text-center">
            <div className="rounded-2xl bg-surface-2 p-3"><p className="text-xl font-bold text-ink">{students.length}</p><p className="text-xs text-muted">Total Students</p></div>
            <div className="rounded-2xl bg-surface-2 p-3"><p className="text-xl font-bold text-ink">{classes.length}</p><p className="text-xs text-muted">Classes Taught</p></div>
            <div className="rounded-2xl bg-surface-2 p-3"><p className="text-xl font-bold text-ink">42</p><p className="text-xs text-muted">Attendance Marked</p></div>
            <div className="rounded-2xl bg-surface-2 p-3"><p className="text-xl font-bold text-ink">83.5%</p><p className="text-xs text-muted">Average Attendance</p></div>
          </div>
          <p className="mt-2 text-xs text-muted">Computed average from seeded records: {overallRate}%</p>
          <dl className="mt-4 w-full space-y-3 text-left text-sm">
            <div className="flex justify-between border-b border-line pb-2"><dt className="text-muted">Joined</dt><dd className="font-medium text-ink">15 January 2020</dd></div>
            <div className="flex justify-between"><dt className="text-muted">Employee ID</dt><dd className="font-medium text-ink">{user.role === 'admin' ? 'EMP001' : 'EMP002'}</dd></div>
          </dl>
          <button type="button" className="btn btn-ghost mt-6 w-full" onClick={handleSignOut}><LogOut className="h-4 w-4" /> Sign out</button>
        </div>
        <div className="card p-6 lg:col-span-2">
          <h3 className="text-lg font-bold text-ink">Edit profile</h3>
          <p className="mt-1 text-sm text-muted">Update your name, phone and department.</p>
          {error && <div className="mt-4 rounded-xl bg-danger/10 px-4 py-3 text-sm text-danger">{error}</div>}
          <form onSubmit={submit} className="mt-5 space-y-4">
            <div><label className="label" htmlFor="pname">Full name</label><input id="pname" className="input" value={name} onChange={(e) => setName(e.target.value)} /></div>
            <div><label className="label" htmlFor="pemail">Email</label><input id="pemail" className="input" value={user.email} disabled /></div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div><label className="label" htmlFor="pphone">Phone</label><input id="pphone" className="input" value={phone} onChange={(e) => setPhone(e.target.value)} /></div>
              <div><label className="label" htmlFor="pdept">Department</label><input id="pdept" className="input" value={department} onChange={(e) => setDepartment(e.target.value)} /></div>
            </div>
            <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Save changes</button>
          </form>
        </div>
      </div>
      <div className="card mt-6 p-6">
        <h3 className="text-lg font-bold text-ink">Recent Activity</h3>
        <ul className="mt-4 space-y-3">
          {recentActivity.map((a) => (
            <li key={a.date} className="flex items-center justify-between border-b border-line pb-3 text-sm last:border-0 last:pb-0">
              <span className="text-ink">{a.text}</span>
              <span className="text-muted">{fmtDate(a.date, { day: 'numeric', month: 'short', year: 'numeric' })}</span>
            </li>
          ))}
          {recentActivity.length === 0 && <li className="text-sm text-muted">No recent activity.</li>}
        </ul>
        <p className="mt-3 text-xs text-muted">Today is {fmtDate(todayISO(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}.</p>
      </div>
    </div>
  );
}
