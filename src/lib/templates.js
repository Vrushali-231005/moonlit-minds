import { fmtDate, fmtMonth, inr, balanceOf, dueDateOf, paidOf } from './utils'

// {parent} {student} {class} {month} {amount} {due_date} {tuition} {phone} {upi}
export const DEFAULT_TEMPLATES = {
  tpl_gentle: `🌙 *{tuition}*

Dear {parent},
Warm greetings! This is a gentle reminder about {student}'s tuition fee.

📘 Class: {class}
🗓️ Month: {month}
💰 Amount: *{amount}*
⏳ Due by: {due_date}

You can pay by cash at the centre or by UPI: {upi}
After paying by UPI, please share the transaction ID.

Thank you for trusting us with {student}'s learning.
— Team {tuition} | {phone}`,
  tpl_due: `🌙 *{tuition} | Fee due*

Dear {parent},
The fee of *{amount}* for {student} (Class {class}) for {month} is due on *{due_date}*.

Pay by UPI: {upi}, or in cash at the centre.
We will send your receipt as soon as the payment is received.

If you have already paid, please ignore this message.
— {tuition} | {phone}`,
  tpl_overdue: `🌙 *{tuition} | Pending fee*

Dear {parent},
We have not yet received *{amount}* towards {student}'s fee for {month}. It was due on {due_date}.

Kindly clear it at your earliest convenience. UPI: {upi}
If there is any difficulty, please call us on {phone}, we will be happy to help.

If you have already paid, please share the transaction ID.
— {tuition}`,
}

export const TEMPLATE_NAMES = { tpl_gentle: 'Gentle reminder', tpl_due: 'Due date', tpl_overdue: 'Overdue' }

export function fillTemplate(text, student, fee, settings) {
  const v = {
    parent: student.parent_name || 'Parent', student: student.full_name, class: student.class_name,
    month: fmtMonth(fee.month), amount: inr(balanceOf(fee)), due_date: fmtDate(dueDateOf(fee, student)),
    tuition: settings.tuition_name, phone: settings.phone || '', upi: settings.upi_id || '(ask at the centre)',
  }
  return text.replace(/\{(\w+)\}/g, (m, k) => v[k] ?? m)
}

export function receiptText(student, fee, p, settings) {
  return `🌙 *${settings.tuition_name}*
*Fee receipt ${p.receipt_no}*

Student: ${student.full_name} (${student.roll_no})
Class: ${student.class_name}
Fee month: ${fmtMonth(fee.month)}
Amount received: *${inr(p.amount)}*
Mode: ${p.mode}${p.reference ? ` (${p.reference})` : ''}
Date: ${fmtDate(p.paid_on)}
Balance for this month: ${inr(Number(fee.amount) - paidOf(fee))}

${settings.receipt_footer || ''}`
}
