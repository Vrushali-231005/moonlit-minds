import { Link } from 'react-router-dom'
import { supabase, q, qAll } from '../../lib/supabase'
import { Loading, Stat, Empty, useLoad } from '../../components/ui'
import { balanceOf, paidOf, inr, fmtMonth, thisMonth, today, attendanceStats } from '../../lib/utils'
import { Moon } from '../../components/Moon'

export default function Dashboard() {
  const { data, error } = useLoad(async () => {
    const [students, fees, att, claims, activity, payments] = await Promise.all([
      qAll(() => supabase.from('students').select('id').eq('is_active', true).order('id')),
      qAll(() => supabase.from('fees').select('*, payments(amount)').order('id')),
      qAll(() => supabase.from('attendance').select('status').eq('day', today()).order('id')),
      q(supabase.from('payment_claims').select('id').eq('status', 'pending')),
      q(supabase.from('activity').select('*').order('created_at', { ascending: false }).limit(12)),
      qAll(() => supabase.from('payments').select('amount').gte('paid_on', thisMonth() + '-01').order('id')),
    ])
    return { students, fees, att, claims, activity, payments }
  }, [])
  if (!data) return <Loading error={error} />

  const month = data.fees.filter((f) => f.month.startsWith(thisMonth()))
  const expected = month.reduce((t, f) => t + Number(f.amount), 0)
  const got = month.reduce((t, f) => t + paidOf(f), 0)
  const received = data.payments.reduce((t, p) => t + Number(p.amount), 0)
  const pending = data.fees.reduce((t, f) => t + balanceOf(f), 0)
  const a = attendanceStats(data.att)

  return (
    <>
      <h1>Today at Moonlit Minds</h1>
      <section className="hero-fee card">
        <FullMoon value={expected ? got / expected : 0} />
        <div>
          <b>{inr(got)} of {inr(expected)}</b>
          <p>{expected ? `${fmtMonth(thisMonth())} fees collected` : `Fees for ${fmtMonth(thisMonth())} are not created yet`}</p>
          <Link className="btn" to="/admin/fees">Open fees</Link>
        </div>
      </section>
      <div className="stats">
        <Stat label="Active students" value={data.students.length} />
        <Stat label="Present today" value={data.att.length ? a.present + a.late : '—'} hint={data.att.length ? `${a.absent} absent` : 'Not marked yet'} />
        <Stat label="Money received this month" value={inr(received)} />
        <Stat label="Total pending fees" value={inr(pending)} />
      </div>
      {data.claims.length > 0 && <p className="notice"><Link to="/admin/fees">{data.claims.length} online payment(s) waiting for your approval</Link></p>}
      <section className="card">
        <h3>Recent activity</h3>
        {data.activity.length ? <ul className="timeline">{data.activity.map((x) => (
          <li key={x.id}><span>{x.message}</span><time>{new Date(x.created_at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</time></li>
        ))}</ul> : <Empty>Nothing yet. <Link to="/admin/students">Register your first student.</Link></Empty>}
      </section>
    </>
  )
}
const FullMoon = ({ value }) => <Moon value={value} size={112} title={`${Math.round(value * 100)}% collected`} />
