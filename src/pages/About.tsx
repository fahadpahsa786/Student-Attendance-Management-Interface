import { motion } from 'framer-motion';
import { BarChart3, ClipboardCheck, Database, FileSpreadsheet, Lock, Moon, Users } from 'lucide-react';
import { PageHeader } from '../components/UI';

const FEATURES = [
  { icon: Users, title: 'Student Management', text: 'Add, edit and organise students by class and section.' },
  { icon: ClipboardCheck, title: 'Attendance Marking', text: 'Mark a whole class present or absent in a few taps.' },
  { icon: FileSpreadsheet, title: 'Records & Export', text: 'Search every record and export it as CSV or Excel.' },
  { icon: BarChart3, title: 'Reports & Analytics', text: 'Class-wise and student-wise trends, with low-attendance alerts.' },
  { icon: Lock, title: 'Secure Access', text: 'Firebase Authentication with admin and teacher roles.' },
  { icon: Database, title: 'Cloud Persistence', text: 'Data lives in Cloud Firestore — or a local demo database.' },
  { icon: Moon, title: 'Dark Mode', text: 'A comfortable light and dark theme, saved per device.' },
];

const STEPS = [
  { n: '1', title: 'Add students', text: 'Create student records with ID, roll number, class and section.' },
  { n: '2', title: 'Mark attendance', text: 'Pick a class, section and date, then mark each student present or absent.' },
  { n: '3', title: 'Review records', text: 'Filter records by class, date or status and correct any entry.' },
  { n: '4', title: 'Generate reports', text: 'See individual, monthly and daily reports and export them as CSV, Excel or PDF.' },
];

const STACK = ['React 19', 'TypeScript/JavaScript', 'HTML5', 'CSS3', 'Tailwind CSS', 'Firebase Authentication', 'Cloud Firestore', 'Recharts', 'Framer Motion', 'Vite'];

export default function About() {
  return (
    <div>
      <PageHeader title="About Project" subtitle="Student Attendance Management System" />
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="card p-6 sm:p-8">
        <h2 className="text-2xl font-bold text-ink">A digital attendance register for modern classrooms</h2>
        <p className="mt-3 max-w-3xl leading-relaxed text-muted">
          SAMS replaces paper registers with a fast, reliable web application. Teachers mark attendance in a few taps,
          administrators oversee every class, and reports surface students who fall below the attendance requirement —
          all saved securely in the cloud and available after every refresh.
        </p>
        <h3 className="mt-8 text-lg font-bold text-ink">Project Overview</h3>
        <p className="mt-2 max-w-3xl leading-relaxed text-muted">
          Maintaining attendance records manually is time-consuming and difficult to review. The proposed system
          develops a web interface using HTML tables to display student attendance records in a structured format —
          with class, section and date selection, automatic percentage calculation, shortage highlighting below 75%,
          and CSV / Excel / PDF export.
        </p>
      </motion.div>

      <h3 className="mb-4 mt-8 text-lg font-bold text-ink">Key Features</h3>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {FEATURES.map((f) => (
          <div key={f.title} className="card p-5">
            <f.icon className="h-5 w-5 text-primary" />
            <p className="mt-2 font-semibold text-ink">{f.title}</p>
            <p className="mt-1 text-sm text-muted">{f.text}</p>
          </div>
        ))}
      </div>

      <h3 className="mb-4 mt-8 text-lg font-bold text-ink">How It Works</h3>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {STEPS.map((s) => (
          <div key={s.n} className="card p-5">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-primary to-accent text-sm font-bold text-white">{s.n}</span>
            <p className="mt-3 font-semibold text-ink">{s.title}</p>
            <p className="mt-1 text-sm text-muted">{s.text}</p>
          </div>
        ))}
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <div className="card p-6">
          <h3 className="text-lg font-bold text-ink">Technology Stack</h3>
          <div className="mt-4 flex flex-wrap gap-2">
            {STACK.map((s) => <span key={s} className="rounded-full bg-surface-2 px-3 py-1.5 text-xs font-semibold text-ink">{s}</span>)}
          </div>
          <h3 className="mt-6 text-lg font-bold text-ink">Firestore collections</h3>
          <ul className="mt-3 space-y-2 text-sm text-muted">
            <li><code className="rounded bg-surface-2 px-1.5 py-0.5 text-ink">students</code> — studentId, roll, name, className, section, email, phone</li>
            <li><code className="rounded bg-surface-2 px-1.5 py-0.5 text-ink">attendance</code> — id = date_student (one entry per student per day)</li>
            <li><code className="rounded bg-surface-2 px-1.5 py-0.5 text-ink">teachers</code> — profile and role (admin/teacher)</li>
            <li><code className="rounded bg-surface-2 px-1.5 py-0.5 text-ink">classes</code> — class structure</li>
          </ul>
        </div>
        <div className="space-y-6">
          <div className="card bg-gradient-to-br from-primary to-accent p-6 text-white">
            <p className="text-xs font-semibold uppercase tracking-widest text-white/75">Developer Information</p>
            <h3 className="mt-2 text-2xl font-bold">MD IQBAL PASHA</h3>
            <p className="mt-1 text-white/85">Roll No: 160923733141</p>
            <p className="mt-4 leading-relaxed text-white/90">
              Designed and developed the complete Student Attendance Management System — UI/UX design, React front-end,
              Firebase authentication and Firestore data model.
            </p>
          </div>
          <div className="card p-6">
            <h3 className="text-lg font-bold text-ink">Demo Accounts</h3>
            <ul className="mt-3 space-y-2 text-sm text-muted">
              <li><span className="font-semibold text-ink">Administrator</span> — admin@school.edu / admin123 (Dr. Rajesh Kumar)</li>
              <li><span className="font-semibold text-ink">Teacher</span> — teacher@school.edu / teacher123 (Ms. Sarah Thomas)</li>
            </ul>
            <p className="mt-3 text-xs text-muted">Data mode: Local demo database (persists in this browser) unless Firebase is configured.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
