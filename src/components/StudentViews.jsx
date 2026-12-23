import { useState } from 'react'
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts'
import { Badge, Empty, Stat } from './ui'
import { Moon } from './Moon'
import { useLang } from '../lib/i18n'
import { attendanceStats, performance, percentOf, fmtDate, fmtMonth, thisMonth } from '../lib/utils'

/* Used by both the admin student page and the student portal. */

export function Performance({ marks, onDelete }) {
  const { t, locale } = useLang()
  if (!marks.length) return <Empty>{t('No test marks yet.')}</Empty>
  const sorted = [...marks].sort((a, b) => a.tests.test_date.localeCompare(b.tests.test_date))
  const p = performance(marks)
  const data = sorted.map((m) => ({ name: m.tests.title, date: fmtDate(m.tests.test_date, locale), score: percentOf(m), average: m.class_avg ?? null }))
  const hasAvg = data.some((d) => d.average != null)
  const subjects = {}
  sorted.forEach((m) => { const v = percentOf(m); if (v != null) (subjects[m.tests.subject] ||= []).push(v) })
  return (
    <>
      <div className="stats">
        <Stat label={t('Average score')} value={p.overall == null ? '—' : p.overall + '%'} moon={(p.overall || 0) / 100} />
        <Stat label={t('Improvement')} value={p.change == null ? '—' : t('{n} points', { n: (p.change > 0 ? '+' : '') + p.change })}
          hint={p.change == null ? t('Needs at least 2 tests') : t('Last {n} test(s) compared with the {n} before', { n: p.n })} />
        <Stat label={t('Tests taken')} value={sorted.filter((m) => !m.absent).length} hint={t('{n} missed', { n: sorted.filter((m) => m.absent).length })} />
      </div>
      <section className="card">
        <h3>{t('Progress over time (%)')}</h3>
        <ResponsiveContainer width="100%" height={260}>
          <LineChart data={data} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
            <CartesianGrid stroke="#ECEDF5" vertical={false} />
            <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#666A8C' }} />
            <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: '#666A8C' }} />
            <Tooltip labelFormatter={(l, pl) => `${l}${pl[0] ? ', ' + pl[0].payload.date : ''}`} />
            {hasAvg && <Legend />}
            <Line type="monotone" dataKey="score" name={t(hasAvg ? 'Student' : 'Score')} stroke="#4B4FA6" strokeWidth={2} dot={{ r: 4 }} connectNulls isAnimationActive={false} />
            {hasAvg && <Line type="monotone" dataKey="average" name={t('Class average')} stroke="#C27C0E" strokeWidth={2} strokeDasharray="5 4" dot={{ r: 4 }} isAnimationActive={false} />}
          </LineChart>
        </ResponsiveContainer>
        <div className="subject-bars">
          {Object.entries(subjects).map(([s, v]) => {
            const a = Math.round(v.reduce((x, y) => x + y, 0) / v.length)
            return <div key={s}><span>{s}</span><div className="bar"><i style={{ width: a + '%' }} /></div><b>{a}%</b></div>
          })}
        </div>
      </section>
      <div className="table-wrap"><table>
        <thead><tr><th>{t('Date')}</th><th>{t('Test')}</th><th>{t('Subject')}</th><th>{t('Marks')}</th><th>{t('Remark')}</th>{onDelete && <th />}</tr></thead>
        <tbody>{[...sorted].reverse().map((m) => (
          <tr key={m.id}>
            <td>{fmtDate(m.tests.test_date, locale)}</td><td>{m.tests.title}</td><td>{m.tests.subject}</td>
            <td>{m.absent ? <Badge status="absent" label={t('absent')} /> : `${m.score} / ${m.tests.max_marks} (${percentOf(m)}%)`}</td>
            <td>{m.remark || '—'}</td>
            {onDelete && <td><button className="link danger" onClick={() => onDelete(m)}>Remove</button></td>}
          </tr>))}
        </tbody>
      </table></div>
    </>
  )
}

const MARK = { present: '✓', absent: '✕', late: '◷', leave: '○' }

export function AttendanceView({ rows }) {
  const { t, locale } = useLang()
  const [month, setMonth] = useState(thisMonth())
  const all = attendanceStats(rows)
  const inMonth = rows.filter((r) => r.day.startsWith(month))
  const byDay = Object.fromEntries(inMonth.map((r) => [Number(r.day.slice(8)), r.status]))
  const [y, m] = month.split('-').map(Number)
  const offset = (new Date(y, m - 1, 1).getDay() + 6) % 7
  const days = new Date(y, m, 0).getDate()
  const s = attendanceStats(inMonth)
  return (
    <>
      <div className="stats">
        <Stat label={t('Overall attendance')} value={all.percent == null ? '—' : all.percent + '%'} moon={(all.percent || 0) / 100} />
        <Stat label={t('Present')} value={all.present + all.late} hint={t('{n} of them late', { n: all.late })} />
        <Stat label={t('Absent')} value={all.absent} hint={t('{n} on leave', { n: all.leave })} />
      </div>
      <section className="card calendar-card">
        <div className="row between">
          <h3>{fmtMonth(month, locale)}</h3>
          <input type="month" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} aria-label={t('Month')} />
        </div>
        <div className="calendar">
          {[1, 2, 3, 4, 5, 6, 7].map((d) => <span key={d} className="dow">{new Date(2024, 0, d).toLocaleDateString(locale, { weekday: 'short' })}</span>)}
          {Array.from({ length: offset }, (_, i) => <span key={'x' + i} />)}
          {Array.from({ length: days }, (_, i) => (
            <span key={i} className={'day ' + (byDay[i + 1] || '')} title={t(byDay[i + 1] || 'not marked')}>
              {i + 1}{byDay[i + 1] && <em>{MARK[byDay[i + 1]]}</em>}
            </span>
          ))}
        </div>
        <p className="legend">{Object.entries(MARK).map(([k, v]) => <span key={k} className={'badge ' + k}>{v} {t(k)}: {s[k]}</span>)}</p>
      </section>
    </>
  )
}

export function Complaints({ rows, action }) {
  const { t, locale } = useLang()
  if (!rows.length) return <Empty>{t('No complaints. All good.')}</Empty>
  return (
    <ul className="list">
      {rows.map((c) => (
        <li key={c.id}>
          <div><b>{c.title}</b><p>{c.details}</p><small className="muted">{fmtDate(c.day, locale)}</small></div>
          <div className="row"><Badge status={c.status} label={t(c.status)} />{action?.(c)}</div>
        </li>
      ))}
    </ul>
  )
}

export const FeeMoon = ({ fee, paid }) => <Moon value={Number(fee.amount) ? paid / Number(fee.amount) : 1} title={`${paid} of ${fee.amount} paid`} />
