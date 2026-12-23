import { useState } from 'react'
import { supabase, q, qAll } from '../../lib/supabase'
import { Loading, Stat, useLoad, useAction } from '../../components/ui'
import FeeTable from '../../components/FeeTable'
import { balanceOf, paidOf, feeStatus, fmtMonth, inr, thisMonth } from '../../lib/utils'

export default function Fees() {
  const [month, setMonth] = useState(thisMonth())
  const [filter, setFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [busy, run] = useAction()
  const { data, error, reload } = useLoad(async () => {
    const [fees, settings, claims] = await Promise.all([
      qAll(() => supabase.from('fees').select('*, students(*), payments(*)').eq('month', month + '-01').order('id')),
      q(supabase.from('settings').select('*').single()),
      q(supabase.from('payment_claims').select('*, students(full_name, class_name), fees(month)').eq('status', 'pending').order('created_at')),
    ])
    fees.sort((a, b) => a.students.full_name.localeCompare(b.students.full_name))
    return { fees, settings, claims }
  }, [month])

  const generate = async () => {
    let n
    if (await run(async () => { n = await q(supabase.rpc('generate_month_fees', { p_month: month + '-01' })) })) {
      reload()
      alert(n ? `${n} fee record(s) created for ${fmtMonth(month)}.` : 'Nothing new to create. Every active student with a fee already has one.')
    }
  }
  const decide = async (c, approve) => {
    if (!confirm(approve ? `Have you seen ${inr(c.amount)} with UTR ${c.utr} in your bank or UPI app? Approving creates a receipt.` : 'Reject this payment request?')) return
    const ok = await run(() => q(approve ? supabase.rpc('approve_claim', { p_claim: c.id }) : supabase.from('payment_claims').update({ status: 'rejected' }).eq('id', c.id)),
      approve ? 'Approved, receipt created' : 'Rejected')
    if (ok) reload()
  }

  const rows = data?.fees.filter((f) => {
    const st = feeStatus(f, f.students)
    return (filter === 'all' || (filter === 'paid' ? st === 'paid' : st !== 'paid')) && f.students.full_name.toLowerCase().includes(search.toLowerCase())
  })

  return (
    <>
      <div className="row between"><h1>Fees</h1><button className="btn" onClick={generate} disabled={busy}>Create fees for {fmtMonth(month)}</button></div>
      <div className="toolbar">
        <input type="month" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} aria-label="Month" />
        <select value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Status"><option value="all">All</option><option value="unpaid">Not fully paid</option><option value="paid">Paid</option></select>
        <input placeholder="Search student" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search student" />
      </div>
      {!data ? <Loading error={error} /> : <>
        {data.claims.length > 0 && <section className="card claims">
          <h3>Online payments to verify</h3>
          <ul className="list">{data.claims.map((c) => (
            <li key={c.id}>
              <div><b>{c.students.full_name}</b> (Class {c.students.class_name})<p>{inr(c.amount)} for {fmtMonth(c.fees.month)}, UTR <code>{c.utr}</code></p></div>
              <div className="row"><button className="btn sm" disabled={busy} onClick={() => decide(c, true)}>Approve</button><button className="btn sm ghost danger" disabled={busy} onClick={() => decide(c, false)}>Reject</button></div>
            </li>))}</ul>
        </section>}
        <div className="stats">
          <Stat label="Expected" value={inr(data.fees.reduce((t, f) => t + Number(f.amount), 0))} />
          <Stat label="Collected" value={inr(data.fees.reduce((t, f) => t + paidOf(f), 0))} />
          <Stat label="Pending" value={inr(data.fees.reduce((t, f) => t + balanceOf(f), 0))} />
        </div>
        <FeeTable rows={rows} settings={data.settings} reload={reload} />
      </>}
    </>
  )
}
