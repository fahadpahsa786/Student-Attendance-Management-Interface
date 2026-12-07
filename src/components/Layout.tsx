import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { BarChart3, ClipboardCheck, FileSpreadsheet, GraduationCap, Info, LayoutDashboard, LogOut, Menu, Moon, Sun, UserCircle, Users, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { cn, initials } from '../lib/utils';
import Footer from './Footer';

const NAV = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/students', label: 'Students', icon: Users },
  { to: '/attendance', label: 'Mark Attendance', icon: ClipboardCheck },
  { to: '/records', label: 'Attendance Records', icon: FileSpreadsheet },
  { to: '/reports', label: 'Reports', icon: BarChart3 },
  { to: '/profile', label: 'Profile', icon: UserCircle },
  { to: '/about', label: 'About Project', icon: Info },
] as const;

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const { user, signOut } = useAuth();
  const { push } = useToast();
  const navigate = useNavigate();
  const handleSignOut = async () => {
    await signOut();
    push('Signed out successfully');
    navigate('/login');
  };
  return (
    <div className="flex h-full flex-col">
      <Link to="/" onClick={onNavigate} className="flex items-center gap-3 px-5 pb-6 pt-6">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-accent text-white shadow-lg shadow-primary/25">
          <GraduationCap className="h-6 w-6" />
        </span>
        <span>
          <span className="block text-lg font-bold leading-tight text-ink">SAMS</span>
          <span className="block text-xs text-muted">Attendance Management</span>
        </span>
      </Link>
      <nav className="flex-1 space-y-1 px-3">
        {NAV.map((item) => (
          <NavLink key={item.to} to={item.to} end={'end' in item && item.end} onClick={onNavigate} className={({ isActive }) => cn('relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition', isActive ? 'text-white' : 'text-muted hover:bg-surface-2 hover:text-ink')}>
            {({ isActive }) => (
              <>
                {isActive && <motion.span layoutId="nav-pill" className="absolute inset-0 rounded-xl bg-gradient-to-r from-primary to-accent" transition={{ type: 'spring', stiffness: 400, damping: 32 }} />}
                <item.icon className="relative z-10 h-5 w-5" />
                <span className="relative z-10">{item.label}</span>
              </>
            )}
          </NavLink>
        ))}
      </nav>
      {user && (
        <div className="border-t border-line p-4">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-primary to-accent text-sm font-bold text-white">{initials(user.name)}</span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-ink">{user.name}</p>
              <p className="text-xs uppercase tracking-wide text-muted">{user.role}</p>
            </div>
            <button type="button" onClick={handleSignOut} className="icon-btn" title="Sign out" aria-label="Sign out"><LogOut className="h-4 w-4" /></button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function Layout() {
  const [drawer, setDrawer] = useState(false);
  const { user, signOut } = useAuth();
  const { dark, toggle } = useTheme();
  const { push } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const current = NAV.find((n) => (n.to === '/' ? location.pathname === '/' : location.pathname.startsWith(n.to)));
  const today = new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  const handleSignOut = async () => {
    await signOut();
    push('Signed out successfully');
    navigate('/login');
  };

  return (
    <div className="min-h-screen">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 border-r border-line bg-surface lg:block">
        <SidebarContent />
      </aside>
      <AnimatePresence>
        {drawer && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-40 bg-black/50 lg:hidden" onClick={() => setDrawer(false)} />
            <motion.aside initial={{ x: -300 }} animate={{ x: 0 }} exit={{ x: -300 }} transition={{ type: 'spring', stiffness: 320, damping: 32 }} className="fixed inset-y-0 left-0 z-50 w-64 bg-surface lg:hidden">
              <button type="button" className="icon-btn absolute right-3 top-5" onClick={() => setDrawer(false)} aria-label="Close menu"><X className="h-5 w-5" /></button>
              <SidebarContent onNavigate={() => setDrawer(false)} />
            </motion.aside>
          </>
        )}
      </AnimatePresence>
      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-line bg-surface/90 px-4 py-3 backdrop-blur sm:px-6">
          <button type="button" className="icon-btn lg:hidden" onClick={() => setDrawer(true)} aria-label="Open menu"><Menu className="h-5 w-5" /></button>
          <h1 className="flex-1 truncate text-lg font-bold text-ink">{current?.label ?? 'Dashboard'}</h1>
          <span className="hidden rounded-full bg-surface-2 px-3 py-1.5 text-xs font-medium text-muted md:inline">{today}</span>
          <button type="button" className="icon-btn" onClick={toggle} aria-label="Toggle dark mode">{dark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}</button>
          <Link to="/profile" className="flex items-center gap-2 rounded-full px-2 py-1 hover:bg-surface-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-primary to-accent text-xs font-bold text-white">{user ? initials(user.name) : '?'}</span>
            <span className="hidden text-sm font-medium text-ink sm:block">{user?.name}</span>
          </Link>
          <button type="button" className="btn btn-ghost hidden !px-3 !py-2 text-sm sm:inline-flex" onClick={handleSignOut}><LogOut className="h-4 w-4" /> Sign out</button>
        </header>
        <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6">
          <motion.div key={location.pathname} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
            <Outlet />
          </motion.div>
          <Footer />
        </main>
      </div>
    </div>
  );
}
