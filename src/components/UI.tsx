import { motion } from 'framer-motion';
import { AlertCircle, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn, initials, pctTone } from '../lib/utils';
import type { Status } from '../lib/types';

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold text-ink">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

const tones: Record<string, string> = {
  blue: 'from-primary to-accent shadow-primary/25',
  green: 'from-success to-emerald-400 shadow-success/25',
  red: 'from-danger to-rose-400 shadow-danger/25',
  purple: 'from-accent to-fuchsia-400 shadow-accent/25',
  amber: 'from-warn to-amber-400 shadow-warn/25',
};

export function StatCard({ label, value, hint, icon: Icon, tone = 'blue', index = 0 }: { label: string; value: string | number; hint?: string; icon: LucideIcon; tone?: keyof typeof tones; index?: number }) {
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.05 }} whileHover={{ y: -4 }} className="card p-5">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-muted">{label}</p>
          <p className="mt-1 text-3xl font-bold text-ink">{value}</p>
          {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
        </div>
        <div className={cn('flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-lg', tones[tone])}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </motion.div>
  );
}

export function Progress({ value }: { value: number }) {
  const v = Math.min(100, Math.max(0, value));
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-surface-2">
      <motion.div initial={{ width: 0 }} animate={{ width: `${v}%` }} transition={{ duration: 0.6 }} className={cn('h-full rounded-full', pctTone(v))} />
    </div>
  );
}

export function StatusBadge({ status }: { status: Status | 'unmarked' }) {
  if (status === 'present') return <span className="rounded-full bg-success/10 px-2.5 py-1 text-xs font-semibold text-success">Present</span>;
  if (status === 'absent') return <span className="rounded-full bg-danger/10 px-2.5 py-1 text-xs font-semibold text-danger">Absent</span>;
  return <span className="rounded-full bg-surface-2 px-2.5 py-1 text-xs font-semibold text-muted">Unmarked</span>;
}

export function Avatar({ name }: { name: string }) {
  return (
    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary to-accent text-xs font-bold text-white">
      {initials(name)}
    </span>
  );
}

export function Empty({ icon: Icon, title, text }: { icon: LucideIcon; title: string; text?: string }) {
  return (
    <div className="flex flex-col items-center justify-center px-4 py-12 text-center">
      <Icon className="h-10 w-10 text-muted" />
      <p className="mt-3 font-semibold text-ink">{title}</p>
      {text && <p className="mt-1 max-w-sm text-sm text-muted">{text}</p>}
    </div>
  );
}

export function Spinner() {
  return <div className="h-8 w-8 animate-spin rounded-full border-2 border-line border-t-primary" role="status" aria-label="Loading" />;
}

export function ErrorNote({ text }: { text: string }) {
  return (
    <div className="flex items-start gap-2 rounded-xl bg-danger/10 px-4 py-3 text-sm text-danger">
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> {text}
    </div>
  );
}
