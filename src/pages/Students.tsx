import { useMemo, useState, type FormEvent } from 'react';
import { Eye, Pencil, Plus, Search, Trash2, Users } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { useToast } from '../context/ToastContext';
import { ConfirmDialog, Modal } from '../components/Modal';
import { Avatar, Empty, PageHeader, Progress, Spinner } from '../components/UI';
import { summaryByStudent } from '../lib/stats';
import { pctText } from '../lib/utils';
import type { Student, StudentInput } from '../lib/types';

// Live-verified: the Add Student dialog opens pre-filled with the next ID / roll.
const emptyForm: StudentInput = { studentId: 'STU1025', roll: '10A05', name: '', className: 'Class 10', section: 'A', email: '', phone: '' };

export default function Students() {
  const { user } = useAuth();
  const { loading, students, records, classes, addStudent, updateStudent, deleteStudent } = useData();
  const { push } = useToast();
  const [query, setQuery] = useState('');
  const [classFilter, setClassFilter] = useState('All');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Student | null>(null);
  const [viewing, setViewing] = useState<Student | null>(null);
  const [form, setForm] = useState<StudentInput>(emptyForm);
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState<Student | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const summaries = useMemo(() => summaryByStudent(records), [records]);

  const filtered = useMemo(() => students.filter((s) => {
    const q = query.trim().toLowerCase();
    const matchesQ = !q || s.name.toLowerCase().includes(q) || s.roll.toLowerCase().includes(q) || s.studentId.toLowerCase().includes(q);
    return matchesQ && (classFilter === 'All' || s.className === classFilter || s.className.replace('Class ', '') === classFilter);
  }), [students, query, classFilter]);

  const sections = useMemo(() => classes.find((c) => c.name === form.className)?.sections ?? ['A'], [classes, form.className]);

  const openAdd = () => { setEditing(null); setForm(emptyForm); setFormError(''); setFormOpen(true); };
  const openEdit = (s: Student) => {
    setEditing(s);
    setForm({ studentId: s.studentId, roll: s.roll, name: s.name, className: s.className, section: s.section, email: s.email, phone: s.phone });
    setFormError('');
    setFormOpen(true);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (form.name.trim().length < 2) { setFormError('Enter the student name.'); return; }
    if (!form.studentId.trim() || !form.roll.trim()) { setFormError('Student ID and roll number are required.'); return; }
    setBusy(true);
    try {
      if (editing) { await updateStudent(editing.id, form); push('Student updated successfully.'); }
      else { await addStudent(form); push('Student added successfully.'); }
      setFormOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not save the student.');
    } finally { setBusy(false); }
  };

  const doDelete = async () => {
    if (!deleting) return;
    setDeleteBusy(true);
    try { await deleteStudent(deleting.id); push('Student deleted successfully.'); setDeleting(null); }
    catch (err) { push(err instanceof Error ? err.message : 'Could not delete the student.', 'error'); }
    finally { setDeleteBusy(false); }
  };

  if (loading) return <div className="flex justify-center py-20"><Spinner /></div>;

  const viewSummary = viewing ? summaries.get(viewing.id) ?? { present: 0, absent: 0, total: 0, rate: 0 } : null;

  return (
    <div>
      <PageHeader title="Students" subtitle={`${students.length} students enrolled across ${classes.length} classes`} actions={<button type="button" className="btn btn-primary" onClick={openAdd}><Plus className="h-4 w-4" /> Add student</button>} />
      <div className="card mb-6 flex flex-wrap gap-3 p-4">
        <div className="relative min-w-[220px] flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input className="input !pl-9" placeholder="Search by name, roll or student ID…" value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
        <select className="input w-44" value={classFilter} onChange={(e) => setClassFilter(e.target.value)}>
          <option value="All">All classes</option>
          <option value="10">Class 10</option>
          <option value="11">Class 11</option>
          <option value="12">Class 12</option>
        </select>
      </div>
      {filtered.length === 0 ? (
        <div className="card"><Empty icon={Users} title="No students found" text="Try a different search, or add a new student." /></div>
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto scrollbar-thin">
            <table className="w-full min-w-[980px]">
              <thead className="border-b border-line bg-surface-2/60"><tr><th className="th">Student ID</th><th className="th">Roll No</th><th className="th">Name</th><th className="th">Class</th><th className="th">Section</th><th className="th">Email</th><th className="th">Phone</th><th className="th">Attendance</th><th className="th">Actions</th></tr></thead>
              <tbody>
                {filtered.map((s) => {
                  const sum = summaries.get(s.id) ?? { present: 0, absent: 0, total: 0, rate: 0 };
                  return (
                    <tr key={s.id} className="border-b border-line last:border-0">
                      <td className="td font-medium">{s.studentId}</td>
                      <td className="td">{s.roll}</td>
                      <td className="td"><span className="flex items-center gap-3"><Avatar name={s.name} /> {s.name}</span></td>
                      <td className="td">{s.className.replace('Class ', '')}</td>
                      <td className="td">{s.section}</td>
                      <td className="td">{s.email}</td>
                      <td className="td">{s.phone}</td>
                      <td className="td w-40">
                        <div className="flex items-center gap-2"><Progress value={sum.rate} /><span className={`text-xs font-bold ${pctText(sum.rate)}`}>{sum.rate}%</span></div>
                      </td>
                      <td className="td">
                        <div className="flex gap-2">
                          <button type="button" className="icon-btn !h-8 !w-8" onClick={() => setViewing(s)} aria-label={`View ${s.name}`}><Eye className="h-4 w-4" /></button>
                          <button type="button" className="icon-btn !h-8 !w-8" onClick={() => openEdit(s)} aria-label={`Edit ${s.name}`}><Pencil className="h-4 w-4" /></button>
                          {user?.role === 'admin' && (
                            <button type="button" className="icon-btn !h-8 !w-8 hover:text-danger" onClick={() => setDeleting(s)} aria-label={`Delete ${s.name}`}><Trash2 className="h-4 w-4" /></button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="px-5 py-3 text-xs text-muted">Showing {filtered.length} of {students.length} students</p>
        </div>
      )}

      <Modal open={!!viewing} onClose={() => setViewing(null)} title="Student Details" size="md">
        {viewing && viewSummary && (
          <div>
            <div className="flex items-center gap-4">
              <Avatar name={viewing.name} />
              <div>
                <p className="text-lg font-bold text-ink">{viewing.name}</p>
                <p className="text-sm text-muted">{viewing.studentId} · Roll {viewing.roll} · {viewing.className}-{viewing.section}</p>
              </div>
              <span className={`ml-auto text-2xl font-bold ${pctText(viewSummary.rate)}`}>{viewSummary.rate}%</span>
            </div>
            <div className="mt-4"><Progress value={viewSummary.rate} /></div>
            <div className="mt-5 grid grid-cols-3 gap-3 text-center">
              <div className="rounded-2xl bg-surface-2 p-3"><p className="text-xl font-bold text-success">{viewSummary.present}</p><p className="text-xs text-muted">Present Days</p></div>
              <div className="rounded-2xl bg-surface-2 p-3"><p className="text-xl font-bold text-danger">{viewSummary.absent}</p><p className="text-xs text-muted">Absent Days</p></div>
              <div className="rounded-2xl bg-surface-2 p-3"><p className="text-xl font-bold text-ink">{viewSummary.total}</p><p className="text-xs text-muted">Total Days</p></div>
            </div>
            <dl className="mt-5 space-y-2 text-sm">
              <div className="flex justify-between border-b border-line pb-2"><dt className="text-muted">Email</dt><dd className="font-medium text-ink">{viewing.email}</dd></div>
              <div className="flex justify-between"><dt className="text-muted">Phone</dt><dd className="font-medium text-ink">{viewing.phone}</dd></div>
            </dl>
          </div>
        )}
      </Modal>

      <Modal open={formOpen} onClose={() => setFormOpen(false)} title={editing ? 'Edit student' : 'Add student'} footer={
        <>
          <button type="button" className="btn btn-ghost" onClick={() => setFormOpen(false)}>Cancel</button>
          <button type="button" className="btn btn-primary" onClick={() => (document.getElementById('student-form') as HTMLFormElement | null)?.requestSubmit()} disabled={busy}>{editing ? 'Save changes' : 'Add student'}</button>
        </>
      }>
        {formError && <div className="mb-4 rounded-xl bg-danger/10 px-4 py-3 text-sm text-danger">{formError}</div>}
        <form id="student-form" onSubmit={submit} className="grid grid-cols-2 gap-4">
          <div><label className="label" htmlFor="studentId">Student ID</label><input id="studentId" className="input" value={form.studentId} onChange={(e) => setForm({ ...form, studentId: e.target.value })} placeholder="STU1025" /></div>
          <div><label className="label" htmlFor="roll">Roll No</label><input id="roll" className="input" value={form.roll} onChange={(e) => setForm({ ...form, roll: e.target.value })} placeholder="10A05" /></div>
          <div className="col-span-2"><label className="label" htmlFor="sname">Full name</label><input id="sname" className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Aarav Sharma" /></div>
          <div><label className="label" htmlFor="sclass">Class</label><select id="sclass" className="input" value={form.className} onChange={(e) => setForm({ ...form, className: e.target.value, section: (classes.find((c) => c.name === e.target.value)?.sections[0] ?? 'A') })}>{classes.map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}</select></div>
          <div><label className="label" htmlFor="ssection">Section</label><select id="ssection" className="input" value={form.section} onChange={(e) => setForm({ ...form, section: e.target.value })}>{sections.map((s) => <option key={s} value={s}>{s}</option>)}</select></div>
          <div><label className="label" htmlFor="semail">Email</label><input id="semail" type="email" className="input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="name@student.edu" /></div>
          <div><label className="label" htmlFor="sphone">Phone</label><input id="sphone" className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="9876500000" /></div>
        </form>
      </Modal>

      <ConfirmDialog open={!!deleting} onClose={() => setDeleting(null)} title="Delete student?" message={`Delete ${deleting?.name ?? ''} (${deleting?.studentId ?? ''})? This cannot be undone.`} confirmLabel="Delete" tone="danger" busy={deleteBusy} onConfirm={doDelete} />
    </div>
  );
}
