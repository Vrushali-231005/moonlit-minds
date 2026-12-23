import { useState } from 'react'
import { Link } from 'react-router-dom'
import { UserPlus, Download } from 'lucide-react'
import { supabase, qAll } from '../../lib/supabase'
import { Loading, Empty, Badge, useLoad } from '../../components/ui'
import StudentForm from '../../components/StudentForm'
import { inr } from '../../lib/utils'

function downloadCsv(rows) {
  const cols = ['roll_no', 'full_name', 'class_name', 'batch', 'parent_name', 'parent_phone', 'student_phone', 'monthly_fee', 'join_date', 'is_active']
  // leading = + - @ would run as a formula in Excel
  const cell = (v) => `"${String(v ?? '').replace(/^[=+\-@]/, "'$&").replace(/"/g, '""')}"`
  const blob = new Blob(['\ufeff' + [cols.join(','), ...rows.map((r) => cols.map((c) => cell(r[c])).join(','))].join('\n')], { type: 'text/csv' })
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: 'students.csv' })
  a.click()
  URL.revokeObjectURL(a.href)
}

export default function Students() {
  const [search, setSearch] = useState('')
  const [cls, setCls] = useState('')
  const [adding, setAdding] = useState(false)
  const { data, error, reload } = useLoad(() => qAll(() => supabase.from('students').select('*').order('full_name').order('id')), [])
  if (!data) return <Loading error={error} />
  const classes = [...new Set(data.map((s) => s.class_name))].sort((a, b) => a.localeCompare(b, 'en', { numeric: true }))
  const rows = data.filter((s) => (!cls || s.class_name === cls) &&
    `${s.full_name} ${s.roll_no} ${s.parent_phone}`.toLowerCase().includes(search.toLowerCase()))

  return (
    <>
      <div className="row between"><h1>Students</h1><button className="btn" onClick={() => setAdding(true)}><UserPlus size={16} /> Register student</button></div>
      <div className="toolbar">
        <input placeholder="Search name, roll no. or mobile" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search students" />
        <select value={cls} onChange={(e) => setCls(e.target.value)} aria-label="Class"><option value="">All classes</option>{classes.map((c) => <option key={c}>{c}</option>)}</select>
        <button className="btn ghost" onClick={() => downloadCsv(rows)}><Download size={16} /> Export CSV</button>
      </div>
      {!rows.length ? <Empty>{data.length ? 'No student matches this search.' : 'No students yet. Use “Register student” to add one.'}</Empty> :
        <div className="table-wrap"><table>
          <thead><tr><th>Name</th><th>Roll no.</th><th>Class</th><th>Parent mobile</th><th>Monthly fee</th><th>Status</th></tr></thead>
          <tbody>{rows.map((s) => (
            <tr key={s.id}>
              <td><Link to={s.id}><span className="avatar small">{s.full_name[0]}</span>{s.full_name}</Link></td>
              <td>{s.roll_no}</td><td>{s.class_name}</td><td>{s.parent_phone}</td><td>{inr(s.monthly_fee)}</td>
              <td><Badge status={s.is_active ? 'active' : 'left'} /></td>
            </tr>))}
          </tbody>
        </table></div>}
      {adding && <StudentForm onClose={() => setAdding(false)} onSaved={reload} />}
    </>
  )
}
