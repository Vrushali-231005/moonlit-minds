import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { LayoutDashboard, Users, CalendarCheck, NotebookPen, IndianRupee, Settings, LogOut, CalendarDays } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { Brand } from '../../components/Moon'

const links = [
  ['/admin', 'Home', LayoutDashboard], ['/admin/students', 'Students', Users], ['/admin/attendance', 'Attendance', CalendarCheck],
  ['/admin/tests', 'Tests', NotebookPen], ['/admin/timetable', 'Timetable', CalendarDays], ['/admin/fees', 'Fees', IndianRupee], ['/admin/settings', 'Settings', Settings],
]

export default function Layout() {
  const nav = useNavigate()
  return (
    <div className="shell">
      <aside>
        <Brand />
        <nav>{links.map(([to, label, Icon]) => <NavLink key={to} to={to} end={to === '/admin'}><Icon size={18} /><span>{label}</span></NavLink>)}</nav>
        <button className="btn ghost logout" onClick={async () => { await supabase.auth.signOut(); nav('/') }}><LogOut size={16} /> Log out</button>
      </aside>
      <main><Outlet /></main>
    </div>
  )
}
