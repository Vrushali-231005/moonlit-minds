import { useEffect, useState } from 'react'
import { supabase, q, qAll } from '../../lib/supabase'
import { Loading, Empty, useLoad, useAction } from '../../components/ui'
import { today } from '../../lib/utils'

export default function Attendance() {
  const [day, setDay] = useState(today())
  const [cls, setCls] = useState('')
  const [marks, setMarks] = useState({})
  const [busy, run] = useAction()
  const { data, error } = useLoad(async () => {
    const [students, saved] = await Promise.all([
      qAll(() => supabase.from('students').select('id, full_name, class_name, roll_no').eq('is_active', true).order('full_name').order('id')),
      qAll(() => supabase.from('attendance').select('student_id, status').eq('day', day).order('id')),
    ])
    return { students, saved }
  }, [day])
  useEffect(() => { if (data) setMarks(Object.fromEntries(data.saved.map((r) => [r.student_id, r.status]))) }, [data])
  if (!data) return <Loading error={error} />

  const classes = [...new Set(data.students.map((s) => s.class_name))].sort((a, b) => a.localeCompare(b, 'en', { numeric: true }))
  const rows = data.students.filter((s) => !cls || s.class_name === cls)
  const allPresent = () => setMarks({ ...marks, ...Object.fromEntries(rows.filter((s) => !marks[s.id]).map((s) => [s.id, 'present'])) })
  const save = () => run(async () => {
    const list = rows.filter((s) => marks[s.id]).map((s) => ({ student_id: s.id, day, status: marks[s.id] }))
    if (!list.length) throw new Error('Mark at least one student first')
    await q(supabase.from('attendance').upsert(list, { onConflict: 'student_id,day' }))
  }, 'Attendance saved')

  return (
    <>
      <h1>Attendance</h1>
      <div className="toolbar">
        <input type="date" value={day} max={today()} onChange={(e) => e.target.value && setDay(e.target.value)} aria-label="Date" />
        <select value={cls} onChange={(e) => setCls(e.target.value)} aria-label="Class"><option value="">All classes</option>{classes.map((c) => <option key={c}>{c}</option>)}</select>
        <button className="btn soft" onClick={allPresent}>Mark the rest present</button>
      </div>
      {!rows.length ? <Empty>No active students.</Empty> : <>
        <ul className="list">{rows.map((s) => (
          <li key={s.id}>
            <div><b>{s.full_name}</b><p className="muted">Class {s.class_name}, {s.roll_no}</p></div>
            <div className="segment" role="group" aria-label={`Attendance for ${s.full_name}`}>
              {['present', 'absent', 'late', 'leave'].map((st) => <button key={st} aria-pressed={marks[s.id] === st} className={marks[s.id] === st ? 'on ' + st : ''} onClick={() => setMarks({ ...marks, [s.id]: st })}>{st}</button>)}
            </div>
          </li>))}</ul>
        <div className="actions sticky"><button className="btn" onClick={save} disabled={busy}>Save attendance</button></div>
      </>}
    </>
  )
}
