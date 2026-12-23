const pad = (n) => String(n).padStart(2, '0')
// local dates (never toISOString: it shifts the day in India)
export const today = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` }
export const thisMonth = () => today().slice(0, 7)
export const fmtDate = (s, locale = 'en-IN') => s ? new Date(s.slice(0, 10) + 'T00:00:00').toLocaleDateString(locale, { day: 'numeric', month: 'short', year: 'numeric' }) : '—'
export const fmtMonth = (s, locale = 'en-IN') => s ? new Date(s.slice(0, 7) + '-01T00:00:00').toLocaleDateString(locale, { month: 'long', year: 'numeric' }) : '—'
export const inr = (n) => '₹' + Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })

export const paidOf = (fee) => (fee.payments || []).reduce((t, p) => t + Number(p.amount), 0)
export const balanceOf = (fee) => Math.max(0, Number(fee.amount) - paidOf(fee))
export const dueDateOf = (fee, student) => `${fee.month.slice(0, 7)}-${pad(student?.due_day || 10)}`
export function feeStatus(fee, student) {
  if (balanceOf(fee) <= 0) return 'paid'
  if (dueDateOf(fee, student) < today()) return 'overdue'
  return paidOf(fee) > 0 ? 'part paid' : 'due'
}

export function attendanceStats(rows) {
  const count = (s) => rows.filter((r) => r.status === s).length
  const present = count('present'), late = count('late'), absent = count('absent'), leave = count('leave')
  const counted = present + late + absent // approved leave is not counted against the student
  return { present, late, absent, leave, percent: counted ? Math.round(((present + late) / counted) * 100) : null }
}

export const percentOf = (m) => m.absent || m.score == null ? null : Math.round((Number(m.score) / Number(m.tests.max_marks)) * 1000) / 10
const avg = (a) => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null
export function performance(marks) {
  const scores = [...marks].sort((a, b) => a.tests.test_date.localeCompare(b.tests.test_date)).map(percentOf).filter((v) => v != null)
  const overall = avg(scores)
  const n = Math.min(3, Math.floor(scores.length / 2))
  const change = n ? avg(scores.slice(-n)) - avg(scores.slice(-2 * n, -n)) : null
  return { overall: overall == null ? null : Math.round(overall), change: change == null ? null : Math.round(change), n }
}

export function waNumber(phone) {
  let d = String(phone || '').replace(/\D/g, '').replace(/^0+/, '')
  if (d.length === 10) d = '91' + d
  return d
}
export const waLink = (phone, text) => `https://wa.me/${waNumber(phone)}?text=${encodeURIComponent(text)}`
export const smsLink = (phone, text) => `sms:+${waNumber(phone)}?body=${encodeURIComponent(text)}`
export const upiLink = (s, amount, note) =>
  `upi://pay?pa=${encodeURIComponent(s.upi_id)}&pn=${encodeURIComponent(s.upi_name || s.tuition_name)}&am=${amount}&cu=INR&tn=${encodeURIComponent(note)}`

export function inWords(num) {
  const one = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen']
  const ten = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety']
  const w = (n) => n < 20 ? one[n] : n < 100 ? `${ten[Math.floor(n / 10)]} ${one[n % 10]}`
    : n < 1000 ? `${one[Math.floor(n / 100)]} Hundred ${w(n % 100)}`
    : n < 1e5 ? `${w(Math.floor(n / 1000))} Thousand ${w(n % 1000)}`
    : n < 1e7 ? `${w(Math.floor(n / 1e5))} Lakh ${w(n % 1e5)}`
    : `${w(Math.floor(n / 1e7))} Crore ${w(n % 1e7)}`
  const rupees = Math.floor(num), paise = Math.round((num - rupees) * 100)
  const text = `Rupees ${w(rupees) || 'Zero'}${paise ? ` and ${w(paise)} Paise` : ''} only`
  return text.replace(/\s+/g, ' ')
}
