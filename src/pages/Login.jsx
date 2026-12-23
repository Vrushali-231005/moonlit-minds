import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { Field, useAction } from '../components/ui'
import { Brand } from '../components/Moon'
import { LangSwitch, useLang } from '../lib/i18n'

export default function Login({ onStudent }) {
  const [who, setWho] = useState('student')
  const [id, setId] = useState('')
  const [pw, setPw] = useState('')
  const [busy, run] = useAction()
  const { t } = useLang()

  const submit = (e) => {
    e.preventDefault()
    run(async () => {
      if (who === 'admin') {
        const { error } = await supabase.auth.signInWithPassword({ email: id, password: pw })
        if (error) throw new Error(error.message)
        const { data } = await supabase.rpc('is_admin')
        if (data !== true) { await supabase.auth.signOut(); throw new Error('This account is not an admin. Run make_admin.sql.') }
      } else {
        const { data, error } = await supabase.rpc('student_login', { p_username: id, p_password: pw })
        if (error) throw new Error(error.message)
        if (data.error) throw new Error(t(data.error))
        onStudent(data.token)
      }
    })
  }
  const pick = (w) => { setWho(w); setId(''); setPw('') }

  return (
    <main className="login">
      <section className="login-art">
        <Brand />
        <div className="crescent" aria-hidden="true" />
        <h1>{t('Every mind has its own phase of shining.')}</h1>
        <p>{t('Marks, attendance and fees, in one calm place.')}</p>
      </section>
      <section className="login-form">
        <form onSubmit={submit}>
          <LangSwitch />
          <h2>{t('Welcome back')}</h2>
          <div className="tabs">
            <button type="button" className={who === 'student' ? 'on' : ''} onClick={() => pick('student')}>{t('Student')}</button>
            <button type="button" className={who === 'admin' ? 'on' : ''} onClick={() => pick('admin')}>{t('Teacher / Admin')}</button>
          </div>
          <Field label={t(who === 'admin' ? 'Email' : 'Username')}>
            <input required type={who === 'admin' ? 'email' : 'text'} autoCapitalize="none" autoComplete="username" value={id} onChange={(e) => setId(e.target.value)} />
          </Field>
          <Field label={t('Password')}>
            <input required type="password" autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} />
          </Field>
          <button className="btn full" disabled={busy}>{t('Log in')}</button>
          {who === 'student' && <p className="muted small">{t('Forgot your password? Ask your teacher to reset it.')}</p>}
        </form>
      </section>
    </main>
  )
}
