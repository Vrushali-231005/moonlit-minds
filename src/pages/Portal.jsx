import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { LogOut, LayoutDashboard, CalendarDays, NotebookPen, CalendarCheck, IndianRupee, MessageSquareWarning } from 'lucide-react'
import { supabase, q } from '../lib/supabase'
import { Badge, Empty, Field, Loading, Modal, Stat, useAction, useLoad } from '../components/ui'
import { Brand } from '../components/Moon'
import Receipt from '../components/Receipt'
import { AttendanceView, Complaints, FeeMoon, Performance } from '../components/StudentViews'
import { Slot, Week, todayNo } from '../components/TimetableView'
import { LangSwitch, useLang } from '../lib/i18n'
import { attendanceStats, balanceOf, feeStatus, fmtDate, fmtMonth, inr, paidOf, percentOf, performance, upiLink } from '../lib/utils'

function PayModal({ token, fee, data, onClose, onSent }) {
  const { settings, student } = data
  const { t, locale } = useLang()
  const [amount, setAmount] = useState(balanceOf(fee))
  const [utr, setUtr] = useState('')
  const [generated, setGenerated] = useState(null)
  const [busy, run] = useAction()
  const link = settings.upi_id ? upiLink(settings, amount, `Fee ${student.roll_no} ${fee.month.slice(0, 7)}`) : null

  useEffect(() => {
    if (!settings.qr_url && link) QRCode.toDataURL(link, { width: 440, margin: 1, color: { dark: '#23264A' } }).then(setGenerated)
  }, [link])

  const submit = (e) => {
    e.preventDefault()
    run(async () => {
      const r = await q(supabase.rpc('student_submit_payment', { p_token: token, p_fee: fee.id, p_amount: Number(amount), p_utr: utr }))
      if (r.error) throw new Error(t(r.error))
      onSent(); onClose()
    }, t('Sent to your teacher for checking'))
  }
  const qr = settings.qr_url || generated

  return (
    <Modal title={t('Pay fee for {m}', { m: fmtMonth(fee.month, locale) })} onClose={onClose}>
      <form onSubmit={submit} className="pay">
        {qr ? <img className="qr" src={qr} alt="UPI QR" /> : <p className="notice">{t('No QR code has been added yet. Please pay at the centre.')}</p>}
        <p><b className="big">{inr(amount)}</b></p>
        {settings.upi_id && <p>UPI ID: <code>{settings.upi_id}</code></p>}
        {link && <a className="btn soft" href={link}>{t('Open a UPI app (on phone)')}</a>}
        <p className="muted small">{t('After paying, enter the transaction ID. Your fee shows as paid once your teacher checks it.')}</p>
        <div className="grid">
          <Field label={t('Amount paid (₹)')}><input type="number" min="1" max={balanceOf(fee)} step="0.01" required value={amount} onChange={(e) => setAmount(e.target.value)} /></Field>
          <Field label={t('Transaction ID (UTR)')}><input required minLength={6} maxLength={40} value={utr} onChange={(e) => setUtr(e.target.value)} /></Field>
        </div>
        <button className="btn full" disabled={busy}>{t('I have paid')}</button>
      </form>
    </Modal>
  )
}

const TABS = [['Overview', LayoutDashboard], ['Timetable', CalendarDays], ['Marks', NotebookPen], ['Attendance', CalendarCheck], ['Fees', IndianRupee], ['Complaints', MessageSquareWarning]]

export default function Portal({ token, onLogout }) {
  const { t, locale } = useLang()
  const [tab, setTab] = useState('Overview')
  const [pay, setPay] = useState(null)
  const [receipt, setReceipt] = useState(null)
  const { data, error, reload } = useLoad(async () => ({ d: await q(supabase.rpc('student_portal', { p_token: token })) }), [token])
  // loaded separately so the profile still opens if the timetable fails
  const tt = useLoad(() => q(supabase.rpc('student_timetable', { p_token: token })), [token])

  useEffect(() => { if (data && !data.d) onLogout() }, [data])
  const logout = async () => { await supabase.rpc('student_logout', { p_token: token }); onLogout() }

  if (!data?.d) return <main className="portal">{error ? <><Loading error={error} /><button className="btn" onClick={logout}>{t('Log out')}</button></> : <p className="muted">{t('Loading…')}</p>}</main>
  const d = data.d, s = d.student
  const att = attendanceStats(d.attendance), perf = performance(d.marks)
  const due = d.fees.reduce((sum, f) => sum + balanceOf(f), 0)
  const unpaid = [...d.fees].reverse().find((f) => balanceOf(f) > 0)
  const latest = d.marks[d.marks.length - 1]
  const todays = (tt.data || []).filter((r) => r.weekday === todayNo())
  const openCount = d.complaints.filter((c) => c.status === 'open').length
  const noTimetable = tt.error ? t('Timetable could not be loaded.') : !tt.data ? t('Loading…') : null

  return (
    <div className="portal">
      <header className="portal-top">
        <Brand name={d.settings.tuition_name} />
        <div className="row wrap"><LangSwitch /><button className="btn ghost" onClick={logout}><LogOut size={16} /> {t('Log out')}</button></div>
      </header>

      <section className="hero">
        <div className="hero-main">
          <div className="avatar">{s.full_name[0]}</div>
          <div>
            <h1>{t('Hello, {name}', { name: s.full_name })}</h1>
            <p>{t('Class {c}', { c: s.class_name })}{s.batch ? `, ${s.batch}` : ''}</p>
          </div>
        </div>
        <dl>
          <div><dt>{t('Roll no.')}</dt><dd>{s.roll_no}</dd></div>
          <div><dt>{t('Joined')}</dt><dd>{fmtDate(s.join_date, locale)}</dd></div>
          <div><dt>{t('Parent')}</dt><dd>{s.parent_name || s.parent_phone}</dd></div>
          {s.school && <div><dt>{t('School')}</dt><dd>{s.school}</dd></div>}
        </dl>
      </section>

      <nav className="portal-tabs">
        {TABS.map(([name, Icon]) => <button key={name} className={name === tab ? 'on' : ''} aria-current={name === tab} onClick={() => setTab(name)}><Icon size={19} /><span>{t(name)}</span></button>)}
      </nav>

      {tab === 'Overview' && <>
        <div className="stats">
          <Stat label={t('Attendance')} value={att.percent == null ? '—' : att.percent + '%'} moon={(att.percent || 0) / 100} hint={t('Days absent: {n}', { n: att.absent })} />
          <Stat label={t('Average score')} value={perf.overall == null ? '—' : perf.overall + '%'} moon={(perf.overall || 0) / 100}
            hint={perf.change == null ? '' : t(perf.change >= 0 ? 'Up {n} points recently' : 'Down {n} points recently', { n: Math.abs(perf.change) })} />
          <Stat label={t('Fee balance')} value={inr(due)} hint={due ? '' : t('All paid')} />
          <Stat label={t('Open complaints')} value={openCount} />
        </div>
        <div className="panels">
          <section className="card">
            <h3>{t("Today's classes")}</h3>
            {noTimetable ? <p className="muted">{noTimetable}</p> : todays.length ? todays.map((r) => <Slot key={r.id} s={r} />) : <p className="muted">{t('No class today.')}</p>}
            <button className="link" onClick={() => setTab('Timetable')}>{t('Full timetable')}</button>
          </section>
          <section className="card">
            <h3>{t('Latest test')}</h3>
            {latest ? <>
              <p className="big">{latest.absent ? t('Absent') : `${latest.score} / ${latest.tests.max_marks}`}</p>
              <p>{latest.tests.title}, {latest.tests.subject}</p>
              <p className="muted small">{fmtDate(latest.tests.test_date, locale)}</p>
              {!latest.absent && percentOf(latest) != null && <div className="bar"><i style={{ width: percentOf(latest) + '%' }} /></div>}
            </> : <p className="muted">{t('No test marks yet.')}</p>}
            <button className="link" onClick={() => setTab('Marks')}>{t('All marks')}</button>
          </section>
          <section className="card">
            <h3>{t('Fee to pay')}</h3>
            {unpaid ? <>
              <p className="big">{inr(balanceOf(unpaid))}</p>
              <p>{fmtMonth(unpaid.month, locale)}</p>
              <p><Badge status={feeStatus(unpaid, s)} label={t(feeStatus(unpaid, s))} /></p>
              <button className="btn" onClick={() => setTab('Fees')}>{t('View and pay')}</button>
            </> : <p className="muted">{t('Nothing to pay right now.')}</p>}
          </section>
        </div>
      </>}
      {tab === 'Timetable' && (noTimetable ? <Empty>{noTimetable}</Empty> : tt.data.length ? <Week rows={tt.data} /> : <Empty>{t('Timetable has not been added yet.')}</Empty>)}
      {tab === 'Marks' && <Performance marks={d.marks} />}
      {tab === 'Attendance' && <AttendanceView rows={d.attendance} />}
      {tab === 'Complaints' && <Complaints rows={d.complaints} />}
      {tab === 'Fees' && (!d.fees.length ? <Empty>{t('No fees have been added yet.')}</Empty> :
        <ul className="list">{d.fees.map((f) => {
          const claim = d.claims.find((c) => c.fee_id === f.id)
          const status = feeStatus(f, s)
          return (
            <li key={f.id}>
              <div className="row">
                <FeeMoon fee={f} paid={paidOf(f)} />
                <div>
                  <b>{fmtMonth(f.month, locale)}</b>
                  <p>{inr(f.amount)}{balanceOf(f) > 0 && `, ${t('balance {a}', { a: inr(balanceOf(f)) })}`}</p>
                  {balanceOf(f) > 0 && claim?.status === 'pending' && <small className="muted">{t('{a} is being checked (UTR {u})', { a: inr(claim.amount), u: claim.utr })}</small>}
                  {balanceOf(f) > 0 && claim?.status === 'rejected' && <small className="danger">{t('Your last payment (UTR {u}) could not be verified. Please contact your teacher.', { u: claim.utr })}</small>}
                </div>
              </div>
              <div className="row wrap">
                <Badge status={status} label={t(status)} />
                {f.payments.map((p) => <button key={p.id} className="link" onClick={() => setReceipt({ fee: f, payment: p })}>{t('Receipt {n}', { n: p.receipt_no.slice(-5) })}</button>)}
                {balanceOf(f) > 0 && claim?.status !== 'pending' && <button className="btn" onClick={() => setPay(f)}>{t('Pay fee')}</button>}
              </div>
            </li>
          )
        })}</ul>)}

      {pay && <PayModal token={token} fee={pay} data={d} onClose={() => setPay(null)} onSent={reload} />}
      {receipt && <Receipt student={s} settings={d.settings} {...receipt} onClose={() => setReceipt(null)} />}
    </div>
  )
}
