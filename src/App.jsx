import { useEffect, useState } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { supabase, configured } from './lib/supabase'
import Login from './pages/Login'
import Portal from './pages/Portal'
import Layout from './pages/admin/Layout'
import Dashboard from './pages/admin/Dashboard'
import Students from './pages/admin/Students'
import StudentDetail from './pages/admin/StudentDetail'
import Attendance from './pages/admin/Attendance'
import Tests from './pages/admin/Tests'
import Fees from './pages/admin/Fees'
import Settings from './pages/admin/Settings'
import Timetable from './pages/admin/Timetable'
import { LangProvider } from './lib/i18n'

export default function App() {
  const [admin, setAdmin] = useState(undefined) // undefined = checking
  const [token, setToken] = useState(() => sessionStorage.getItem('mm_student'))

  useEffect(() => {
    let turn = 0
    const check = async (session) => {
      const mine = ++turn
      if (!session) return setAdmin(false)
      const { data } = await supabase.rpc('is_admin')
      if (mine !== turn) return
      setAdmin(data === true)
      if (data !== true) supabase.auth.signOut()
    }
    supabase.auth.getSession().then(({ data }) => check(data.session))
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      // deferred: calling Supabase inside this callback can deadlock
      if (event === 'SIGNED_IN' || event === 'SIGNED_OUT') setTimeout(() => check(session), 0)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  const studentLogin = (t) => { t ? sessionStorage.setItem('mm_student', t) : sessionStorage.removeItem('mm_student'); setToken(t) }

  if (!configured) return <main className="setup"><h1>Connect Supabase</h1><p>Copy <code>.env.example</code> to <code>.env</code>, add your project URL and key, then restart <code>npm run dev</code>. Steps are in README.md.</p></main>
  if (admin === undefined) return <p className="setup muted">Loading…</p>

  return (
    <Routes>
      <Route path="/" element={admin ? <Navigate to="/admin" /> : token ? <Navigate to="/me" /> : <LangProvider><Login onStudent={studentLogin} /></LangProvider>} />
      <Route path="/me" element={token ? <LangProvider><Portal token={token} onLogout={() => studentLogin(null)} /></LangProvider> : <Navigate to="/" />} />
      <Route path="/admin" element={admin ? <Layout /> : <Navigate to="/" />}>
        <Route index element={<Dashboard />} />
        <Route path="students" element={<Students />} />
        <Route path="students/:id" element={<StudentDetail />} />
        <Route path="attendance" element={<Attendance />} />
        <Route path="tests" element={<Tests />} />
        <Route path="fees" element={<Fees />} />
        <Route path="timetable" element={<Timetable />} />
        <Route path="settings" element={<Settings />} />
      </Route>
      <Route path="*" element={<Navigate to="/" />} />
    </Routes>
  )
}
