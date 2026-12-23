import { useState } from 'react'
import { Plus, Copy } from 'lucide-react'
import { supabase, q, qAll } from '../lib/supabase'
import { Loading, Modal, Field, useLoad, useAction } from './ui'
import { Week, dayName } from './TimetableView'

const DAYS = [1, 2, 3, 4, 5, 6, 7]

function SlotForm({ slot, student, onClose, onSaved }) {
  const [f, setF] = useState(() => slot
    ? { weekday: slot.weekday, start_time: slot.start_time.slice(0, 5), end_time: slot.end_time.slice(0, 5), subject: slot.subject, teacher: slot.teacher || '', room: slot.room || '' }
    : { weekday: 1, start_time: '17:00', end_time: '18:00', subject: '', teacher: '', room: '' })
  const [days, setDays] = useState([1])
  const [busy, run] = useAction()
  const bind = (k) => ({ value: f[k], onChange: (e) => setF({ ...f, [k]: e.target.value }) })
  const toggle = (d) => setDays(days.includes(d) ? days.filter((x) => x !== d) : [...days, d])

  const submit = async (e) => {
    e.preventDefault()
    const ok = await run(async () => {
      if (f.end_time <= f.start_time) throw new Error('End time must be after start time')
      if (slot) await q(supabase.from('timetable').update(f).eq('id', slot.id))
      else {
        if (!days.length) throw new Error('Pick at least one day')
        await q(supabase.from('timetable').insert(days.map((weekday) => ({ ...f, weekday, student_id: student.id }))))
      }
    }, 'Timetable saved')
    if (ok) { onSaved(); onClose() }
  }

  return (
    <Modal title={slot ? `Edit class for ${student.full_name}` : `Add a class for ${student.full_name}`} onClose={onClose}>
      <form onSubmit={submit}>
        {slot
          ? <Field label="Day"><select value={f.weekday} onChange={(e) => setF({ ...f, weekday: Number(e.target.value) })}>{DAYS.map((d) => <option key={d} value={d}>{dayName(d, 'en-IN')}</option>)}</select></Field>
          : <fieldset className="days"><legend>Days (pick one or more)</legend>{DAYS.map((d) => <button type="button" key={d} aria-pressed={days.includes(d)} className={days.includes(d) ? 'on' : ''} onClick={() => toggle(d)}>{dayName(d, 'en-IN').slice(0, 3)}</button>)}</fieldset>}
        <div className="grid">
          <Field label="Subject"><input required {...bind('subject')} /></Field>
          <Field label="Teacher"><input {...bind('teacher')} /></Field>
          <Field label="Starts"><input type="time" required {...bind('start_time')} /></Field>
          <Field label="Ends"><input type="time" required {...bind('end_time')} /></Field>
          <Field label="Room"><input {...bind('room')} /></Field>
        </div>
        <div className="actions"><button className="btn" disabled={busy}>Save</button></div>
      </form>
    </Modal>
  )
}

function CopyForm({ student, onClose, onSaved }) {
  const [from, setFrom] = useState('')
  const [busy, run] = useAction()
  const { data, error } = useLoad(() => qAll(() => supabase.from('students').select('id, full_name, class_name').neq('id', student.id).order('full_name').order('id')), [student.id])

  const submit = async (e) => {
    e.preventDefault()
    const ok = await run(async () => {
      const rows = await q(supabase.from('timetable').select('weekday, start_time, end_time, subject, teacher, room').eq('student_id', from))
      if (!rows.length) throw new Error('That student has no timetable yet')
      const mine = await q(supabase.from('timetable').select('weekday, start_time, subject').eq('student_id', student.id))
      const key = (r) => `${r.weekday} ${r.start_time} ${r.subject}`
      const have = new Set(mine.map(key))
      const add = rows.filter((r) => !have.has(key(r))).map((r) => ({ ...r, student_id: student.id }))
      if (add.length) await q(supabase.from('timetable').insert(add))
    }, 'Timetable copied')
    if (ok) { onSaved(); onClose() }
  }

  return (
    <Modal title={`Copy a timetable to ${student.full_name}`} onClose={onClose}>
      {!data ? <Loading error={error} /> : <form onSubmit={submit}>
        <Field label="Copy from"><select required value={from} onChange={(e) => setFrom(e.target.value)}>
          <option value="">Choose a student</option>
          {data.map((s) => <option key={s.id} value={s.id}>{s.full_name} (Class {s.class_name})</option>)}
        </select></Field>
        <p className="muted small">Their classes are added to this timetable. You can then edit them.</p>
        <div className="actions"><button className="btn" disabled={busy}>Copy</button></div>
      </form>}
    </Modal>
  )
}

/** One student's weekly timetable, with add, edit, copy and remove. */
export default function TimetableEditor({ student }) {
  const [modal, setModal] = useState(null)
  const [, run] = useAction()
  const { data, error, reload } = useLoad(() => q(supabase.from('timetable').select('*').eq('student_id', student.id).order('weekday').order('start_time')), [student.id])
  if (error) return <p className="notice bad">Could not load the timetable: {error}. Run supabase/schema.sql in Supabase.</p>
  if (!data) return <Loading />

  const remove = async (s) => {
    if (confirm(`Remove ${s.subject} on ${dayName(s.weekday, 'en-IN')}?`) && await run(() => q(supabase.from('timetable').delete().eq('id', s.id)), 'Removed')) reload()
  }

  return (
    <>
      <div className="actions">
        <button className="btn ghost" onClick={() => setModal({ type: 'copy' })}><Copy size={16} /> Copy from another student</button>
        <button className="btn" onClick={() => setModal({ type: 'slot' })}><Plus size={16} /> Add class</button>
      </div>
      <Week rows={data} action={(s) => (
        <div className="row"><button className="link" onClick={() => setModal({ type: 'slot', slot: s })}>Edit</button><button className="link danger" onClick={() => remove(s)}>Remove</button></div>
      )} />
      {modal?.type === 'slot' && <SlotForm slot={modal.slot} student={student} onClose={() => setModal(null)} onSaved={reload} />}
      {modal?.type === 'copy' && <CopyForm student={student} onClose={() => setModal(null)} onSaved={reload} />}
    </>
  )
}
