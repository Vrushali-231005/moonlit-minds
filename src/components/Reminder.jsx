import { useState } from 'react'
import { Send, MessageSquare, Copy } from 'lucide-react'
import { Modal, Field, useToast } from './ui'
import { DEFAULT_TEMPLATES, TEMPLATE_NAMES, fillTemplate } from '../lib/templates'
import { feeStatus, dueDateOf, today, waLink, smsLink, fmtMonth } from '../lib/utils'
import { supabase } from '../lib/supabase'

export default function Reminder({ student, fee, settings, onClose }) {
  const toast = useToast()
  const first = feeStatus(fee, student) === 'overdue' ? 'tpl_overdue' : dueDateOf(fee, student) === today() ? 'tpl_due' : 'tpl_gentle'
  const make = (k) => fillTemplate(settings[k] || DEFAULT_TEMPLATES[k], student, fee, settings)
  const [kind, setKind] = useState(first)
  const [text, setText] = useState(() => make(first))
  const [phone, setPhone] = useState(student.parent_phone)

  const log = async (via) => {
    const { error } = await supabase.from('activity').insert({
      student_id: student.id, kind: 'reminder',
      message: `${via} reminder opened for ${student.full_name}, ${fmtMonth(fee.month)}`,
    })
    if (error) toast(error.message, true)
  }

  return (
    <Modal title={`Fee reminder for ${student.full_name}`} onClose={onClose}>
      <div className="tabs">
        {Object.entries(TEMPLATE_NAMES).map(([k, n]) => (
          <button key={k} className={k === kind ? 'on' : ''} onClick={() => { setKind(k); setText(make(k)) }}>{n}</button>
        ))}
      </div>
      <Field label="Send to">
        <select value={phone} onChange={(e) => setPhone(e.target.value)}>
          <option value={student.parent_phone}>Parent: {student.parent_phone}</option>
          {student.student_phone && <option value={student.student_phone}>Student: {student.student_phone}</option>}
        </select>
      </Field>
      <Field label="Message (you can edit it)">
        <textarea rows={13} value={text} onChange={(e) => setText(e.target.value)} />
      </Field>
      <p className="muted small">This opens WhatsApp or your SMS app with the message filled in. Press send there.</p>
      <div className="actions">
        <a className="btn" href={waLink(phone, text)} target="_blank" rel="noreferrer" onClick={() => log('WhatsApp')}><Send size={16} /> Open WhatsApp</a>
        <a className="btn soft" href={smsLink(phone, text)} onClick={() => log('SMS')}><MessageSquare size={16} /> Open SMS</a>
        <button className="btn ghost" onClick={() => navigator.clipboard.writeText(text).then(() => toast('Message copied'))}><Copy size={16} /> Copy</button>
      </div>
    </Modal>
  )
}
