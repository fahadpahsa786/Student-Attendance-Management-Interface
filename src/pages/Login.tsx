import { useState, type FormEvent } from 'react';
import { Navigate } from 'react-router-dom';
import { BarChart3, ClipboardCheck, Eye, EyeOff, GraduationCap, Loader2, Moon, Sun, Users } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { firebaseConfigured } from '../lib/service';
import { cn } from '../lib/utils';
import Footer from '../components/Footer';

const DEMO = [
  { label: 'Administrator', email: 'admin@school.edu', password: 'admin123' },
  { label: 'Teacher', email: 'teacher@school.edu', password: 'teacher123' },
];

export default function Login() {
  const { user, signIn, register } = useAuth();
  const { dark, toggle } = useTheme();
  const { push } = useToast();
  const [tab, setTab] = useState<'signin' | 'register'>('signin');
  const [name, setName] = useState('');
  const [department, setDepartment] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/" replace />;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { setError('Enter a valid email address.'); return; }
    if (password.length < 6) { setError('Password must be at least 6 characters.'); return; }
    if (tab === 'register') {
      if (name.trim().length < 2) { setError('Enter your full name.'); return; }
      if (!/^\+?\d[\d\s-]{7,15}$/.test(phone.trim())) { setError('Enter a valid phone number.'); return; }
      if (password !== confirm) { setError('Passwords must match.'); return; }
    }
    setBusy(true);
    try {
      if (tab === 'signin') {
        await signIn(email.trim(), password);
        push('Sign in back! Signed in successfully.');
      } else {
        await register({ name: name.trim(), email: email.trim(), password, department: department.trim(), phone: phone.trim() });
        push('Account created! Welcome to SAMS.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col">
      <div className="flex flex-1">
        <div className="hidden flex-1 flex-col justify-center bg-gradient-to-br from-primary to-accent p-12 text-white lg:flex">
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/20"><GraduationCap className="h-7 w-7" /></span>
            <span className="text-2xl font-bold">SAMS</span>
          </div>
          <h1 className="mt-12 text-4xl font-bold leading-tight">Every student. Every class. Accounted for.</h1>
          <p className="mt-4 max-w-md text-white/85">A digital attendance register for modern classrooms — mark attendance in a few taps and see who needs attention, instantly.</p>
          <div className="mt-10 flex flex-wrap gap-3">
            {[
              { icon: Users, label: 'Student records' },
              { icon: ClipboardCheck, label: 'One-tap marking' },
              { icon: BarChart3, label: 'Smart reports' },
            ].map((f) => (
              <span key={f.label} className="inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-2 text-sm font-medium"><f.icon className="h-4 w-4" /> {f.label}</span>
            ))}
          </div>
        </div>
        <div className="flex flex-1 flex-col items-center justify-center px-4 py-10">
          <div className="w-full max-w-md">
            <div className="mb-6 flex items-center justify-between">
              <span className="flex items-center gap-2 lg:hidden"><GraduationCap className="h-7 w-7 text-primary" /><span className="text-xl font-bold text-ink">SAMS</span></span>
              <button type="button" className="icon-btn ml-auto" onClick={toggle} aria-label="Toggle dark mode">{dark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}</button>
            </div>
            <div className="card p-6 sm:p-8">
              <div className="grid grid-cols-2 gap-1 rounded-xl bg-surface-2 p-1">
                {(['signin', 'register'] as const).map((t) => (
                  <button key={t} type="button" onClick={() => { setTab(t); setError(''); }} className={cn('rounded-lg py-2 text-sm font-semibold', tab === t ? 'bg-surface text-ink shadow' : 'text-muted')}>{t === 'signin' ? 'Sign in' : 'Register'}</button>
                ))}
              </div>
              <h2 className="mt-6 text-xl font-bold text-ink">{tab === 'signin' ? 'Welcome back' : 'Create your account'}</h2>
              <p className="mt-1 text-sm text-muted">{tab === 'signin' ? 'Sign in to manage attendance.' : 'Register as a teacher to get started.'}</p>
              {error && <div className="mt-4 rounded-xl bg-danger/10 px-4 py-3 text-sm text-danger">{error}</div>}
              <form onSubmit={submit} className="mt-5 space-y-4">
                {tab === 'register' && (
                  <>
                    <div><label className="label" htmlFor="name">Full name</label><input id="name" className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ms. Sarah Thomas" /></div>
                    <div className="grid grid-cols-2 gap-3">
                      <div><label className="label" htmlFor="department">Department</label><input id="department" className="input" value={department} onChange={(e) => setDepartment(e.target.value)} placeholder="Computer Science" /></div>
                      <div><label className="label" htmlFor="phone">Phone</label><input id="phone" className="input" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="9876505678" /></div>
                    </div>
                  </>
                )}
                <div><label className="label" htmlFor="email">Email</label><input id="email" type="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="teacher@school.edu" /></div>
                <div>
                  <label className="label" htmlFor="password">Password</label>
                  <div className="relative">
                    <input id="password" type={showPw ? 'text' : 'password'} className="input pr-11" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />
                    <button type="button" className="absolute right-3 top-1/2 -translate-y-1/2 text-muted" onClick={() => setShowPw((s) => !s)} aria-label="Toggle password visibility">{showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button>
                  </div>
                </div>
                {tab === 'register' && (
                  <div><label className="label" htmlFor="confirm">Confirm password</label><input id="confirm" type="password" className="input" value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder="••••••••" /></div>
                )}
                <button type="submit" className="btn btn-primary w-full" disabled={busy}>
                  {busy && <Loader2 className="h-4 w-4 animate-spin" />} {tab === 'signin' ? 'Sign in securely' : 'Create account'}
                </button>
              </form>
              <div className="mt-6">
                <p className="text-center text-xs font-semibold uppercase tracking-wide text-muted">Demo accounts{firebaseConfigured ? ' (create these in Firebase Auth)' : ''}</p>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  {DEMO.map((d) => (
                    <button key={d.email} type="button" className="btn btn-ghost text-xs" onClick={() => { setEmail(d.email); setPassword(d.password); setTab('signin'); }}>
                      {d.label}<span className="block text-[11px] font-normal text-muted">{d.email}</span>
                    </button>
                  ))}
                </div>
                <p className="mt-4 text-center text-xs text-muted">Data mode: {firebaseConfigured ? 'Firebase Firestore' : 'Local demo database (persists in this browser)'}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
}
