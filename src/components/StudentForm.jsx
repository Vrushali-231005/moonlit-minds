import { useState } from 'react'
import { Modal, Field, useAction } from './ui'
import { supabase, q } from '../lib/supabase'
import { today } from '../lib/utils'

const blank = () => ({ full_name: '', class_name: '', batch: '', school: '', dob: '', parent_name: '', parent_phone: '', student_phone: '', address: '', join_date: today(), monthly_fee: '', due_day: 10, is_active: true })
const phoneRule = { inputMode: 'tel', pattern: '[0-9+ \\-]{10,16}', title: 'Enter a 10 digit mobile number' }

export default function StudentForm({ student, username, onClose, onSaved }) {
  const [f, setF] = useState(() => ({ ...blank(), ...Object.fromEntries(Object.entries(student || {}).map(([k, v]) => [k, v ?? ''])) }))
  const [login, setLogin] = useState({ username: username || '', password: '' })
  const [busy, run] = useAction()
  const bind = (k) => ({ value: f[k], onChange: (e) => setF({ ...f, [k]: e.target.value }) })

  const submit = async (e) => {
    e.preventDefault()
    const ok = await run(async () => {
      if (!student) {
        await q(supabase.rpc('register_student', { p: f, p_username: login.username, p_password: login.password }))
      } else {
        const { id, roll_no, created_at, ...rest } = f
        await q(supabase.from('students').update({ ...rest, dob: rest.dob || null }).eq('id', student.id))
        if (login.username && (login.username !== username || login.password))
          await q(supabase.rpc('set_student_login', { p_student: student.id, p_username: login.username, p_password: login.password }))
      }
    }, student ? 'Changes saved' : 'Student registered')
    if (ok) { onSaved(); onClose() }
  }

  return (
    <Modal wide title={student ? 'Edit student' : 'Register a student'} onClose={onClose}>
      <form onSubmit={submit}>
        <h3>Student</h3>
        <div className="grid">
          <Field label="Full name *"><input required {...bind('full_name')} /></Field>
          <Field label="Class *"><input required placeholder="e.g. 10" {...bind('class_name')} /></Field>
          <Field label="Batch"><input placeholder="e.g. Evening 5 to 7" {...bind('batch')} /></Field>
          <Field label="School"><input {...bind('school')} /></Field>
          <Field label="Date of birth"><input type="date" {...bind('dob')} /></Field>
          <Field label="Joining date"><input type="date" required {...bind('join_date')} /></Field>
        </div>
        <h3>Parent and contact</h3>
        <div className="grid">
          <Field label="Parent name"><input {...bind('parent_name')} /></Field>
          <Field label="Parent mobile *"><input required {...phoneRule} {...bind('parent_phone')} /></Field>
          <Field label="Student mobile"><input {...phoneRule} {...bind('student_phone')} /></Field>
          <Field label="Address" span><input {...bind('address')} /></Field>
        </div>
        <h3>Fees</h3>
        <div className="grid">
          <Field label="Monthly fee (₹) *"><input type="number" min="0" step="0.01" required {...bind('monthly_fee')} /></Field>
          <Field label="Due day of month (1 to 28)"><input type="number" min="1" max="28" required {...bind('due_day')} /></Field>
          {student && <Field label="Status"><select value={String(f.is_active)} onChange={(e) => setF({ ...f, is_active: e.target.value === 'true' })}><option value="true">Active</option><option value="false">Left the tuition</option></select></Field>}
        </div>
        <h3>Student login</h3>
        <div className="grid">
          <Field label={student ? 'Username' : 'Username *'}><input required={!student || !!username} minLength={3} autoCapitalize="none" autoComplete="off" value={login.username} onChange={(e) => setLogin({ ...login, username: e.target.value })} /></Field>
          <Field label={username ? 'New password (leave empty to keep)' : student ? 'Password' : 'Password *'}><input type="text" required={!student} minLength={6} autoComplete="off" value={login.password} onChange={(e) => setLogin({ ...login, password: e.target.value })} /></Field>
        </div>
        <p className="muted small">Note the password now. It is stored encrypted and cannot be shown again, only reset.</p>
        <div className="actions"><button className="btn" disabled={busy}>{student ? 'Save changes' : 'Register student'}</button></div>
      </form>
    </Modal>
  )
}
