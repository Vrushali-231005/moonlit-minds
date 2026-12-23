import { useLang } from '../lib/i18n'

export const todayNo = () => new Date().getDay() || 7 // 1 = Monday
export const clock = (s) => { const [h, m] = s.split(':').map(Number); return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}` }
// 1 January 2024 was a Monday
export const dayName = (n, locale) => new Date(2024, 0, n).toLocaleDateString(locale, { weekday: 'long' })

export function Slot({ s, action }) {
  return (
    <div className="slot">
      <b>{s.subject}</b>
      <span>{clock(s.start_time)} – {clock(s.end_time)}</span>
      {(s.teacher || s.room) && <small>{[s.teacher, s.room].filter(Boolean).join(', ')}</small>}
      {action}
    </div>
  )
}

export function Week({ rows, action }) {
  const { t, locale } = useLang()
  const days = [1, 2, 3, 4, 5, 6, ...(rows.some((r) => r.weekday === 7) ? [7] : [])]
  return (
    <div className="week">
      {days.map((d) => {
        const list = rows.filter((r) => r.weekday === d).sort((a, b) => a.start_time.localeCompare(b.start_time))
        return (
          <section key={d} className={d === todayNo() ? 'now' : ''}>
            <h3>{dayName(d, locale)}{d === todayNo() && <em>{t('Today')}</em>}</h3>
            {list.length ? list.map((s) => <Slot key={s.id} s={s} action={action?.(s)} />) : <p className="muted small">{t('No class')}</p>}
          </section>
        )
      })}
    </div>
  )
}
