import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ReceiptText, Send, IndianRupee } from 'lucide-react'
import { Badge, Empty, useAction } from './ui'
import Receipt from './Receipt'
import Reminder from './Reminder'
import PaymentForm from './PaymentForm'
import { FeeMoon } from './StudentViews'
import { supabase, q } from '../lib/supabase'
import { balanceOf, feeStatus, fmtMonth, inr, paidOf } from '../lib/utils'

/** rows: fee records with .students and .payments */
export default function FeeTable({ rows, settings, reload, byMonth }) {
  const [open, setOpen] = useState(null) // { type, feeId, paymentId }
  const [, run] = useAction()
  // keep the snapshot: a paid row can drop out of a filtered list while its receipt is open
  const fee = open && (rows.find((f) => f.id === open.fee.id) || open.fee)
  const payment = open?.payment && (fee?.payments.find((p) => p.id === open.payment.id) || open.payment)
  const close = () => setOpen(null)

  const editAmount = async (f) => {
    const v = prompt(`Fee for ${fmtMonth(f.month)} (₹)`, f.amount)
    if (v === null) return
    if (v.trim() === '' || !(Number(v) >= paidOf(f))) return alert('Enter a number that is not less than the amount already paid.')
    if (await run(() => q(supabase.from('fees').update({ amount: Number(v) }).eq('id', f.id)), 'Fee updated')) reload()
  }

  return (
    <>
      {!rows.length ? <Empty>No fee records here. Create them from the Fees page.</Empty> : <div className="table-wrap stack"><table>
        <thead><tr><th>{byMonth ? 'Month' : 'Student'}</th><th>Fee</th><th>Paid</th><th>Balance</th><th>Status</th><th>Actions</th></tr></thead>
        <tbody>{rows.map((f) => {
          const paid = paidOf(f)
          return (
            <tr key={f.id}>
              <td><span className="row"><FeeMoon fee={f} paid={paid} />{byMonth ? fmtMonth(f.month) : <Link to={`/admin/students/${f.student_id}`}>{f.students.full_name} <small className="muted">Class {f.students.class_name}</small></Link>}</span></td>
              <td data-label="Fee"><button className="link" title="Change fee amount" onClick={() => editAmount(f)}>{inr(f.amount)}</button></td>
              <td data-label="Paid">{inr(paid)}</td><td data-label="Balance">{inr(balanceOf(f))}</td>
              <td data-label="Status"><Badge status={feeStatus(f, f.students)} /></td>
              <td><div className="row wrap">
                {balanceOf(f) > 0 && <>
                  <button className="btn sm" onClick={() => setOpen({ type: 'pay', fee: f })}><IndianRupee size={14} /> Mark paid</button>
                  <button className="btn sm soft" onClick={() => setOpen({ type: 'remind', fee: f })}><Send size={14} /> Send reminder</button>
                </>}
                {f.payments.map((p) => <button key={p.id} className="btn sm ghost" onClick={() => setOpen({ type: 'receipt', fee: f, payment: p })}><ReceiptText size={14} /> {f.payments.length > 1 ? `Receipt ${p.receipt_no.slice(-5)}` : 'Generate receipt'}</button>)}
              </div></td>
            </tr>
          )
        })}</tbody>
      </table></div>}
      {fee && open.type === 'pay' && <PaymentForm student={fee.students} fee={fee} onClose={close}
        onPaid={(p) => { setOpen({ type: 'receipt', fee, payment: p }); reload() }} />}
      {fee && open.type === 'remind' && <Reminder student={fee.students} fee={fee} settings={settings} onClose={close} />}
      {fee && open.type === 'receipt' && <Receipt canSend student={fee.students} settings={settings} onClose={close} payment={payment}
        fee={fee.payments.some((p) => p.id === payment.id) ? fee : { ...fee, payments: [...fee.payments, payment] }} />}
    </>
  )
}
