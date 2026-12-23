import { useState } from 'react'
import { useNavigate, useParams, Link } from 'react-router-dom'
import { Pencil, Trash2, Plus } from 'lucide-react'
import { supabase, q, qAll } from '../../lib/supabase'
import { Loading, Empty, Stat, Field, Modal, useLoad, useAction } from '../../components/ui'
import StudentForm from '../../components/StudentForm'
import FeeTable from '../../components/FeeTable'
import TimetableEditor from '../../components/TimetableEditor'
import { AttendanceView, Complaints, Performance } from '../../components/StudentViews'
import { attendanceStats, performance, balanceOf, inr, fmtDate, today } from '../../lib/utils'

function ComplaintForm({ studentId, onClose, onSaved }) {
  const [f, setF] = useState({ title: '', details: '', day: today() })
  const [busy, run] = useAction()
  const bind = (k) => ({ value: f[k], onChange: (e) => setF({ ...f, [k]: e.target.value }) })
  const submit = async (e) => {
    e.preventDefault()
    if (await run(() => q(supabase.from('complaints').insert({ ...f, student_id: studentId })), 'Complaint added')) { onSaved(); onClose() }
  }
  return (
    <Modal title="Add a complaint" onClose={onClose}>
      <form onSubmit={submit}>
        <Field label="Title"><input required placeholder="e.g. Homework not done" {...bind('title')} /></Field>
        <Field label="Details"><textarea rows={4} {...bind('details')} /></Field>
        <Field label="Date"><input type="date" required {...bind('day')} /></Field>
        <p className="muted small">The student can see this in their login.</p>
        <div className="actions"><button className="btn" disabled={busy}>Add complaint</button></div>
      </form>
    </Modal>
  )
}

export default function StudentDetail() {
  const { id } = useParams()
  const nav = useNavigate()
  const [tab, setTab] = useState('Overview')
  const [modal, setModal] = useState(null)
  const [, run] = useAction()
  const { data, error, reload } = useLoad(async () => {
    const [student, login, attendance, marks, fees, complaints, activity, settings] = await Promise.all([
      q(supabase.from('students').select('*').eq('id', id).single()),
      q(supabase.from('student_logins').select('username').eq('student_id', id).maybeSingle()),
      qAll(() => supabase.from('attendance').select('*').eq('student_id', id).order('day')),
      qAll(() => supabase.from('marks').select('*, tests(*)').eq('student_id', id).order('id')),
      q(supabase.from('fees').select('*, payments(*)').eq('student_id', id).order('month', { ascending: false })),
      q(supabase.from('complaints').select('*').eq('student_id', id).order('day', { ascending: false })),
      q(supabase.from('activity').select('*').eq('student_id', id).order('created_at', { ascending: false }).limit(100)),
      q(supabase.from('settings').select('*').single()),
    ])
    return { student, username: login?.username, attendance, marks, fees, complaints, activity, settings }
  }, [id])
  if (!data) return <Loading error={error} />
  const s = data.student
  const att = attendanceStats(data.attendance), perf = performance(data.marks)
  const act = async (fn, msg) => { if (await run(fn, msg)) reload() }

  const remove = async () => {
    if (!confirm(`Delete ${s.full_name} with all marks, attendance, fees and receipts? This cannot be undone.\n\nIf they only left the tuition, use Edit and set status to "Left".`)) return
    if (await run(() => q(supabase.from('students').delete().eq('id', id)), 'Student deleted')) nav('/admin/students')
  }

  return (
    <>
      <Link to="/admin/students" className="muted">Back to students</Link>
      <section className="profile">
        <div className="avatar">{s.full_name[0]}</div>
        <div>
          <h1>{s.full_name}</h1>
          <p>Class {s.class_name}{s.batch ? `, ${s.batch}` : ''}{!s.is_active && ' (left)'}</p>
          <p className="muted">Roll {s.roll_no}, username {data.username || 'not set'}, joined {fmtDate(s.join_date)}</p>
          <p className="muted">{s.parent_name || 'Parent'}: {s.parent_phone}{s.school ? `, ${s.school}` : ''}</p>
        </div>
        <div className="row">
          <button className="btn soft" onClick={() => setModal('edit')}><Pencil size={16} /> Edit</button>
          <button className="btn ghost danger" onClick={remove}><Trash2 size={16} /> Delete</button>
        </div>
      </section>
      <nav className="tabs">{['Overview', 'Timetable', 'Marks', 'Attendance', 'Fees', 'Complaints', 'Activity'].map((t) => <button key={t} className={t === tab ? 'on' : ''} onClick={() => setTab(t)}>{t}</button>)}</nav>

      {tab === 'Overview' && <div className="stats">
        <Stat label="Attendance" value={att.percent == null ? '—' : att.percent + '%'} moon={(att.percent || 0) / 100} hint={`Days absent: ${att.absent}`} />
        <Stat label="Average score" value={perf.overall == null ? '—' : perf.overall + '%'} moon={(perf.overall || 0) / 100} />
        <Stat label="Fee balance" value={inr(data.fees.reduce((t, f) => t + balanceOf(f), 0))} />
        <Stat label="Open complaints" value={data.complaints.filter((c) => c.status === 'open').length} />
      </div>}
      {tab === 'Timetable' && <TimetableEditor student={s} />}
      {tab === 'Marks' && <><p className="muted">Add marks from the <Link to="/admin/tests">Tests</Link> page.</p>
        <Performance marks={data.marks} onDelete={(m) => confirm('Remove this mark?') && act(() => q(supabase.from('marks').delete().eq('id', m.id)), 'Mark removed')} /></>}
      {tab === 'Attendance' && <AttendanceView rows={data.attendance} />}
      {tab === 'Fees' && <FeeTable rows={data.fees.map((f) => ({ ...f, students: s }))} settings={data.settings} reload={reload} byMonth />}
      {tab === 'Complaints' && <>
        <div className="actions"><button className="btn" onClick={() => setModal('complaint')}><Plus size={16} /> Add complaint</button></div>
        <Complaints rows={data.complaints} action={(c) => <>
          <button className="link" onClick={() => act(() => q(supabase.from('complaints').update({ status: c.status === 'open' ? 'resolved' : 'open' }).eq('id', c.id)), 'Updated')}>{c.status === 'open' ? 'Mark resolved' : 'Reopen'}</button>
          <button className="link danger" onClick={() => confirm('Delete this complaint?') && act(() => q(supabase.from('complaints').delete().eq('id', c.id)), 'Deleted')}>Delete</button>
        </>} /></>}
      {tab === 'Activity' && (data.activity.length ? <ul className="timeline card">{data.activity.map((x) => (
        <li key={x.id}><span>{x.message}</span><time>{new Date(x.created_at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</time></li>))}</ul> : <Empty>No activity yet.</Empty>)}

      {modal === 'edit' && <StudentForm student={s} username={data.username} onClose={() => setModal(null)} onSaved={reload} />}
      {modal === 'complaint' && <ComplaintForm studentId={id} onClose={() => setModal(null)} onSaved={reload} />}
    </>
  )
}
