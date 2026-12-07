import { Heart } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="mt-12 border-t border-line pt-6 pb-2 text-center">
      <p className="text-sm font-semibold text-ink">
        Designed &amp; Developed By <span className="bg-linear-to-r from-primary to-accent bg-clip-text text-transparent">MD IQBAL PASHA</span> <span className="text-muted">|</span> Roll No: 160923733141
      </p>
      <p className="mt-1.5 inline-flex items-center gap-1 text-xs text-muted">
        © {new Date().getFullYear()} Student Attendance Management System · Built with <Heart className="h-3 w-3 fill-danger text-danger" /> React, Tailwind CSS &amp; Firebase
      </p>
    </footer>
  );
}
