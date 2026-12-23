import { Printer, Send, Copy } from 'lucide-react'
import { Modal, useToast } from './ui'
import { Brand } from './Moon'
import { fmtDate, fmtMonth, inr, inWords, paidOf, waLink } from '../lib/utils'
import { receiptText } from '../lib/templates'

export default function Receipt({ student, fee, payment, settings, onClose, canSend }) {
  const toast = useToast()
  const text = receiptText(student, fee, payment, settings)
  const balance = Number(fee.amount) - paidOf(fee)
  return (
    <Modal title="Fee receipt" onClose={onClose}>
      <article className="receipt">
        <div className="receipt-head">
          <div>
            <Brand name={settings.tuition_name} />
            <p className="muted">{settings.address}{settings.address && <br />}{settings.phone}</p>
          </div>
          <div className="right">
            <strong>{payment.receipt_no}</strong>
            <p className="muted">{fmtDate(payment.paid_on)}</p>
          </div>
        </div>
        <dl>
          <dt>Received from</dt><dd>{student.parent_name || student.full_name}</dd>
          <dt>Student</dt><dd>{student.full_name} ({student.roll_no})</dd>
          <dt>Class</dt><dd>{student.class_name}{student.batch ? `, ${student.batch}` : ''}</dd>
          <dt>Fee for</dt><dd>{fmtMonth(fee.month)}</dd>
          <dt>Paid by</dt><dd>{payment.mode}{payment.reference ? `, ref ${payment.reference}` : ''}</dd>
        </dl>
        <div className="receipt-amount">
          <div><b>{inr(payment.amount)}</b><p>{inWords(Number(payment.amount))}</p></div>
          <span className="seal">{balance <= 0 ? 'Paid in full' : 'Part payment'}</span>
        </div>
        <table className="plain"><tbody>
          <tr><td>Monthly fee</td><td className="right">{inr(fee.amount)}</td></tr>
          <tr><td>Total paid for this month</td><td className="right">{inr(paidOf(fee))}</td></tr>
          <tr><td>Balance</td><td className="right">{inr(balance)}</td></tr>
        </tbody></table>
        <p className="receipt-foot">{settings.receipt_footer}<br /><small>Computer-generated receipt.</small></p>
      </article>
      <div className="actions no-print">
        <button className="btn" onClick={() => window.print()}><Printer size={16} /> Print or save PDF</button>
        {canSend && <a className="btn soft" href={waLink(student.parent_phone, text)} target="_blank" rel="noreferrer"><Send size={16} /> Send on WhatsApp</a>}
        <button className="btn ghost" onClick={() => navigator.clipboard.writeText(text).then(() => toast('Receipt copied'))}><Copy size={16} /> Copy text</button>
      </div>
    </Modal>
  )
}
