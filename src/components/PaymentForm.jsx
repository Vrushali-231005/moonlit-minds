import { useState } from 'react'
import { Modal, Field, useAction } from './ui'
import { supabase, q } from '../lib/supabase'
import { balanceOf, fmtMonth, inr, today } from '../lib/utils'

export default function PaymentForm({ student, fee, onClose, onPaid }) {
  const [f, setF] = useState({ amount: balanceOf(fee), mode: 'Cash', reference: '', paid_on: today() })
  const [busy, run] = useAction()
  const bind = (k) => ({ value: f[k], onChange: (e) => setF({ ...f, [k]: e.target.value }) })
  const submit = (e) => {
    e.preventDefault()
    run(async () => {
      const p = await q(supabase.from('payments').insert({ ...f, fee_id: fee.id, student_id: student.id }).select().single())
      onPaid(p)
    }, 'Payment saved')
  }
  return (
    <Modal title={`${student.full_name}: ${fmtMonth(fee.month)}`} onClose={onClose}>
      <form onSubmit={submit}>
        <p>Balance due: <b>{inr(balanceOf(fee))}</b></p>
        <div className="grid">
          <Field label="Amount received (₹)"><input type="number" required min="1" step="0.01" max={balanceOf(fee)} {...bind('amount')} /></Field>
          <Field label="Paid on"><input type="date" required {...bind('paid_on')} /></Field>
          <Field label="Mode"><select {...bind('mode')}><option>Cash</option><option>UPI</option><option>Bank transfer</option><option>Cheque</option></select></Field>
          <Field label="Reference / UTR"><input {...bind('reference')} /></Field>
        </div>
        <div className="actions"><button className="btn" disabled={busy}>Save and create receipt</button></div>
      </form>
    </Modal>
  )
}
