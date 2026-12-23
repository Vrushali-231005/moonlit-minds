import { useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { supabase, q, qAll } from '../../lib/supabase'
import { Loading, Empty, Modal, Field, useLoad, useAction } from '../../components/ui'
import { fmtDate, today } from '../../lib/utils'

function NewTest({ classes, onClose, onSaved }) {
  const [f, setF] = useState({ title: '', subject: '', class_name: classes[0] || '', test_date: today(), max_marks: 50 })
  const [busy, run] = useAction()
  const bind = (k) => ({ value: f[k], required: true, onChange: (e) => setF({ ...f, [k]: e.target.value }) })
  const submit = async (e) => {
    e.preventDefault()
    let t
    if (await run(async () => { t = await q(supabase.from('tests').insert(f).select().single()) }, 'Test created')) { onSaved(t); onClose() }
  }
  return (
    <Modal title="New test" onClose={onClose}>
      <form onSubmit={submit}>
        <div className="grid">
          <Field label="Test name"><input placeholder="e.g. Unit test 2" {...bind('title')} /></Field>
          <Field label="Subject"><input placeholder="e.g. Maths" {...bind('subject')} /></Field>
          <Field label="Class"><select {...bind('class_name')}>{classes.map((c) => <option key={c}>{c}</option>)}</select></Field>
          <Field label="Date"><input type="date" {...bind('test_date')} /></Field>
          <Field label="Maximum marks"><input type="number" min="1" step="0.5" {...bind('max_marks')} /></Field>
        </div>
        <div className="actions"><button className="btn" disabled={busy || !classes.length}>Create test</button></div>
        {!classes.length && <p className="muted">Register a student first.</p>}
      </form>
    </Modal>
  )
}

function EnterMarks({ test, onClose }) {
  const [edit, setEdit] = useState({})
  const [busy, run] = useAction()
  const { data, error } = useLoad(async () => {
    const [students, marks] = await Promise.all([
      qAll(() => supabase.from('students').select('id, full_name').eq('class_name', test.class_name).eq('is_active', true).order('full_name').order('id')),
      qAll(() => supabase.from('marks').select('*').eq('test_id', test.id).order('id')),
    ])
    return { students, saved: Object.fromEntries(marks.map((m) => [m.student_id, m])) }
  }, [test.id])
  const row = (id) => edit[id] || { score: data.saved[id]?.score ?? '', absent: data.saved[id]?.absent ?? false, remark: data.saved[id]?.remark ?? '' }
  const set = (id, patch) => setEdit({ ...edit, [id]: { ...row(id), ...patch } })

  const save = async (e) => {
    e.preventDefault()
    const list = Object.entries(edit).filter(([, r]) => r.absent || r.score !== '' || r.remark)
      .map(([student_id, r]) => ({ test_id: test.id, student_id, absent: r.absent, remark: r.remark || null, score: r.absent || r.score === '' ? null : Number(r.score) }))
    if (await run(async () => { if (list.length) await q(supabase.from('marks').upsert(list, { onConflict: 'test_id,student_id' })) }, 'Marks saved')) onClose()
  }

  return (
    <Modal wide title={`${test.title}: ${test.subject}, Class ${test.class_name} (out of ${test.max_marks})`} onClose={onClose}>
      {!data ? <Loading error={error} /> : <form onSubmit={save}>
        <div className="table-wrap"><table>
          <thead><tr><th>Student</th><th>Marks</th><th>Absent</th><th>Remark</th></tr></thead>
          <tbody>{data.students.map((s) => (
            <tr key={s.id}>
              <td>{s.full_name}</td>
              <td><input className="score" type="number" min="0" max={test.max_marks} step="0.5" disabled={row(s.id).absent} value={row(s.id).absent ? '' : row(s.id).score} onChange={(e) => set(s.id, { score: e.target.value })} aria-label={`Marks for ${s.full_name}`} /></td>
              <td><input type="checkbox" checked={row(s.id).absent} onChange={(e) => set(s.id, { absent: e.target.checked })} aria-label={`${s.full_name} was absent`} /></td>
              <td><input value={row(s.id).remark} onChange={(e) => set(s.id, { remark: e.target.value })} aria-label={`Remark for ${s.full_name}`} /></td>
            </tr>))}
          </tbody>
        </table></div>
        <div className="actions"><button className="btn" disabled={busy}>Save marks</button></div>
      </form>}
    </Modal>
  )
}

export default function Tests() {
  const [adding, setAdding] = useState(false)
  const [marking, setMarking] = useState(null)
  const [, run] = useAction()
  const { data, error, reload } = useLoad(async () => {
    const [tests, students] = await Promise.all([
      qAll(() => supabase.from('tests').select('*').order('test_date', { ascending: false }).order('id')),
      qAll(() => supabase.from('students').select('class_name').eq('is_active', true).order('id')),
    ])
    return { tests, classes: [...new Set(students.map((s) => s.class_name))].sort((a, b) => a.localeCompare(b, 'en', { numeric: true })) }
  }, [])
  if (!data) return <Loading error={error} />
  const remove = async (t) => {
    if (confirm(`Delete “${t.title}” and all its marks?`) && await run(() => q(supabase.from('tests').delete().eq('id', t.id)), 'Test deleted')) reload()
  }
  return (
    <>
      <div className="row between"><h1>Tests and marks</h1><button className="btn" onClick={() => setAdding(true)}><Plus size={16} /> New test</button></div>
      {!data.tests.length ? <Empty>No tests yet. Create one, then enter marks for the class.</Empty> :
        <ul className="list">{data.tests.map((t) => (
          <li key={t.id}>
            <div><b>{t.title}</b><p className="muted">{t.subject}, Class {t.class_name}, {fmtDate(t.test_date)}, out of {t.max_marks}</p></div>
            <div className="row"><button className="btn sm soft" onClick={() => setMarking(t)}>Enter marks</button><button className="icon-btn" aria-label="Delete test" onClick={() => remove(t)}><Trash2 size={16} /></button></div>
          </li>))}</ul>}
      {adding && <NewTest classes={data.classes} onClose={() => setAdding(false)} onSaved={(t) => { reload(); setMarking(t) }} />}
      {marking && <EnterMarks test={marking} onClose={() => setMarking(null)} />}
    </>
  )
}
