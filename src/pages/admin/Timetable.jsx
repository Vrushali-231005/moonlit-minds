import { useState } from 'react'
import { supabase, qAll } from '../../lib/supabase'
import { Loading, Empty, useLoad } from '../../components/ui'
import TimetableEditor from '../../components/TimetableEditor'

export default function Timetable() {
  const [picked, setPicked] = useState('')
  const { data, error } = useLoad(() => qAll(() => supabase.from('students').select('id, full_name, class_name, roll_no').eq('is_active', true).order('full_name').order('id')), [])
  if (!data) return <Loading error={error} />
  const student = data.find((s) => s.id === picked) || data[0]

  return (
    <>
      <h1>Timetable</h1>
      {!student ? <Empty>Register a student first, then add their timetable.</Empty> : <>
        <div className="toolbar">
          <select value={student.id} onChange={(e) => setPicked(e.target.value)} aria-label="Student">
            {data.map((s) => <option key={s.id} value={s.id}>{s.full_name} (Class {s.class_name}, {s.roll_no})</option>)}
          </select>
        </div>
        <TimetableEditor key={student.id} student={student} />
      </>}
    </>
  )
}
