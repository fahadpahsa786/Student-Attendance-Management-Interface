import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, ClipboardCheck, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { useToast } from '../context/ToastContext';
import { ConfirmDialog, Modal } from '../components/Modal';
import { Avatar, Empty, PageHeader, Spinner, StatusBadge } from '../components/UI';
import { attendanceId, type AttendanceRecord, type Status } from '../lib/types';
import { cn, fmtDate, todayISO } from '../lib/utils';

export default function MarkAttendance() {
  const { user } = useAuth();
  const { loading, students, records, classes, saveAttendance } = useData();
  const { push } = useToast();
  const [cls, setCls] = useState('Class 10');
  const [section, setSection] = useState('A');
  const [date, setDate] = useState(todayISO());
  const [marks, setMarks] = useState<Record<string, Status>>({});
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [warnOpen, setWarnOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [pendingFill, setPendingFill] = useState(false);

  const sections = useMemo(() => classes.find((c) => c.name === cls)?.sections ?? [], [classes, cls]);
  // LIVE QUIRK (reproduced, not fixed): the roster is by class only, not class+section —
  // with Class 10 / Section A selected the live page lists all 8 Class 10 students,
  // including the 10-B rolls (Rohan Verma 10B01, Sana Fatima 10B02, …).
  const roster = useMemo(() => students.filter((s) => s.className === cls), [students, cls]);
  const existing = useMemo(() => records.filter((r) => r.date === date && r.className === cls), [records, date, cls]);

  useEffect(() => {
    if (!cls && classes.length > 0) setCls(classes[0]!.name);
  }, [classes, cls]);
  useEffect(() => {
    if (sections.length > 0 && !sections.includes(section)) setSection(sections[0]!);
  }, [sections, section]);
  useEffect(() => {
    const m: Record<string, Status> = {};
    const n: Record<string, string> = {};
    for (const r of existing) { m[r.studentDocId] = r.status; n[r.studentDocId] = r.note ?? ''; }
    setMarks(m);
    setNotes(n);
  }, [existing]);

  const present = Object.values(marks).filter((s) => s === 'present').length;
  const absent = Object.values(marks).filter((s) => s === 'absent').length;
  const unmarked = roster.length - present - absent;
  const dirty = existing.length === 0 || roster.some((s) => marks[s.id] !== existing.find((r) => r.studentDocId === s.id)?.status);

  const setAll = (status: Status) => {
    const m: Record<string, Status> = {};
    for (const s of roster) m[s.id] = status;
    setMarks(m);
  };

  const startSave = () => {
    if (roster.length === 0) return;
    if (present + absent === 0) { push('Mark at least one student before saving.', 'error'); return; }
    if (unmarked > 0) setWarnOpen(true);
    else { setPendingFill(false); setConfirmOpen(true); }
  };

  const doSave = async () => {
    setSaving(true);
    try {
      const finalMarks: Record<string, Status> = { ...marks };
      if (pendingFill) for (const s of roster) if (!finalMarks[s.id]) finalMarks[s.id] = 'absent';
      const recs: AttendanceRecord[] = roster.filter((s) => finalMarks[s.id]).map((s) => ({
        id: attendanceId(date, s.id),
        date,
        studentDocId: s.id,
        studentId: s.studentId,
        roll: s.roll,
        name: s.name,
        className: s.className,
        section: s.section,
        status: finalMarks[s.id]!,
        note: notes[s.id] ?? '',
        markedBy: user?.name ?? '',
        updatedAt: Date.now(),
      }));
      await saveAttendance(recs);
      setMarks(finalMarks);
      push(`Attendance saved for ${cls}-${section} on ${fmtDate(date)} (${recs.length} students)`);
    } catch (err) {
      push(err instanceof Error ? err.message : 'Could not save attendance.', 'error');
    } finally {
      setSaving(false);
      setWarnOpen(false);
      setConfirmOpen(false);
    }
  };

  if (loading) return <div className="flex justify-center py-20"><Spinner /></div>;

  return (
    <div>
      <PageHeader title={`Mark attendance for Class ${cls.replace('Class ', '')}${section} for ${fmtDate(date, { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' })}`} subtitle={`${roster.length} students, ${present} present, ${absent} absent, ${unmarked} unmarked`} />
      <div className="card mb-6 flex flex-wrap items-end gap-4 p-5">
        <div>
          <label className="label" htmlFor="class">Class</label>
          <select id="class" className="input w-40" value={cls} onChange={(e) => setCls(e.target.value)}>
            {classes.map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="section">Section</label>
          <select id="section" className="input w-28" value={section} onChange={(e) => setSection(e.target.value)}>
            {sections.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="date">Date</label>
          <input id="date" type="date" className="input w-44" value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
        <div className="ml-auto flex flex-wrap items-center gap-2 text-sm">
          <span className="rounded-full bg-success/10 px-3 py-1 font-semibold text-success">{present} Present</span>
          <span className="rounded-full bg-danger/10 px-3 py-1 font-semibold text-danger">{absent} Absent</span>
          <span className="rounded-full bg-surface-2 px-3 py-1 font-semibold text-muted">{unmarked} Unmarked</span>
          <button type="button" className="btn btn-ghost !px-3 !py-2" onClick={() => setAll('present')}>All present</button>
          <button type="button" className="btn btn-ghost !px-3 !py-2" onClick={() => setAll('absent')}>All absent</button>
          <button type="button" className="btn btn-primary" onClick={startSave} disabled={saving || roster.length === 0 || !dirty}>
            {saving && <Loader2 className="h-4 w-4 animate-spin" />} Save attendance
          </button>
        </div>
      </div>

      <p className="mb-4 text-xs text-muted">Note: this page lists all sections of the selected class — with Section A selected, Class 10-B students are listed too, as on the live site.</p>
      {roster.length === 0 ? (
        <div className="card"><Empty icon={ClipboardCheck} title="No students in this class / section" text="Choose another class or section, or add students from the Students page." /></div>
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto scrollbar-thin">
            <table className="w-full min-w-[760px]">
              <thead className="border-b border-line bg-surface-2/60"><tr><th className="th">Student</th><th className="th">Roll No</th><th className="th">Student ID</th><th className="th">Status</th><th className="th">Note</th><th className="th">Mark</th></tr></thead>
              <tbody>
                {roster.map((s) => (
                  <tr key={s.id} className="border-b border-line last:border-0">
                    <td className="td"><span className="flex items-center gap-3"><Avatar name={s.name} /> {s.name}</span></td>
                    <td className="td">{s.roll}</td>
                    <td className="td">{s.studentId}</td>
                    <td className="td">{marks[s.id] ? <StatusBadge status={marks[s.id]!} /> : <StatusBadge status="unmarked" />}</td>
                    <td className="td"><input className="input !w-36 !py-1.5 text-xs" value={notes[s.id] ?? ''} onChange={(e) => setNotes((n) => ({ ...n, [s.id]: e.target.value }))} placeholder="Note…" aria-label={`Note for ${s.name}`} /></td>
                    <td className="td">
                      <div className="flex gap-2">
                        <button type="button" onClick={() => setMarks((m) => ({ ...m, [s.id]: 'present' }))} className={cn('btn !px-3 !py-1.5 text-xs', marks[s.id] === 'present' ? 'btn-success' : 'btn-ghost')}>Present</button>
                        <button type="button" onClick={() => setMarks((m) => ({ ...m, [s.id]: 'absent' }))} className={cn('btn !px-3 !py-1.5 text-xs', marks[s.id] === 'absent' ? 'btn-danger' : 'btn-ghost')}>Absent</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal open={warnOpen} onClose={() => setWarnOpen(false)} title="Unmarked students" size="sm" footer={
        <>
          <button type="button" className="btn btn-ghost" onClick={() => setWarnOpen(false)}>Go back</button>
          <button type="button" className="btn btn-primary" onClick={() => { setPendingFill(true); setWarnOpen(false); setConfirmOpen(true); }}>Mark rest absent &amp; save</button>
        </>
      }>
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-warn/10 text-warn"><AlertTriangle className="h-5 w-5" /></span>
          <p className="text-sm leading-relaxed text-muted">{unmarked} student{unmarked === 1 ? '' : 's'} {unmarked === 1 ? 'is' : 'are'} still unmarked for {cls}-{section} on {fmtDate(date)}. Unmarked students will be treated as absent if you continue.</p>
        </div>
      </Modal>

      <ConfirmDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title="Save attendance?"
        message={`Save attendance for ${cls}-${section} on ${fmtDate(date)}? ${present} present, ${absent} absent${pendingFill ? `, ${unmarked} unmarked will be saved as absent` : ''}.`}
        confirmLabel="Save"
        busy={saving}
        onConfirm={doSave}
      />
    </div>
  );
}
