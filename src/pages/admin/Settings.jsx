import { useState } from 'react'
import { supabase, q } from '../../lib/supabase'
import { Loading, Field, useLoad, useAction } from '../../components/ui'
import { DEFAULT_TEMPLATES, TEMPLATE_NAMES } from '../../lib/templates'

export default function Settings() {
  const { data, error } = useLoad(() => q(supabase.from('settings').select('*').single()), [])
  if (!data) return <Loading error={error} />
  return <Form initial={data} />
}

function Form({ initial }) {
  const [f, setF] = useState(() => {
    const o = Object.fromEntries(Object.entries(initial).map(([k, v]) => [k, v ?? '']))
    for (const k in DEFAULT_TEMPLATES) o[k] ||= DEFAULT_TEMPLATES[k]
    return o
  })
  const [busy, run] = useAction()
  const bind = (k) => ({ value: f[k], onChange: (e) => setF((x) => ({ ...x, [k]: e.target.value })) })

  const persist = async (values) => {
    const row = { ...values }
    for (const k in DEFAULT_TEMPLATES) if (row[k] === DEFAULT_TEMPLATES[k]) row[k] = null
    await q(supabase.from('settings').update(row).eq('id', 1))
  }
  const upload = (e) => {
    const file = e.target.files[0]
    e.target.value = ''
    if (!file) return
    run(async () => {
      if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 2e6) throw new Error('Choose a PNG, JPG or WebP image under 2 MB')
      const path = `qr-${Date.now()}.${file.type.split('/')[1]}`
      await q(supabase.storage.from('qr').upload(path, file))
      const qr_url = supabase.storage.from('qr').getPublicUrl(path).data.publicUrl
      await persist({ ...f, qr_url })
      setF((x) => ({ ...x, qr_url }))
    }, 'QR code saved')
  }
  const save = (e) => { e.preventDefault(); run(() => persist(f), 'Settings saved') }

  return (
    <>
      <h1>Settings</h1>
      <form onSubmit={save}>
        <section className="card">
          <h3>Tuition details (shown on receipts)</h3>
          <div className="grid">
            <Field label="Tuition name"><input required {...bind('tuition_name')} /></Field>
            <Field label="Phone"><input {...bind('phone')} /></Field>
            <Field label="Address" span><input {...bind('address')} /></Field>
            <Field label="Line at the bottom of receipts" span><input {...bind('receipt_footer')} /></Field>
          </div>
        </section>
        <section className="card">
          <h3>Payment QR</h3>
          <p className="muted">Upload your own QR image, or leave it empty and enter a UPI ID: the app then makes a QR with the exact amount.</p>
          <div className="grid">
            <Field label="UPI ID"><input placeholder="name@bank" {...bind('upi_id')} /></Field>
            <Field label="Name on UPI account"><input {...bind('upi_name')} /></Field>
            <Field label="QR image"><input type="file" accept="image/png,image/jpeg,image/webp" onChange={upload} /></Field>
          </div>
          {f.qr_url && <div className="row"><img className="qr small" src={f.qr_url} alt="Current payment QR" /><button type="button" className="link danger" onClick={() => setF((x) => ({ ...x, qr_url: '' }))}>Remove (then save)</button></div>}
        </section>
        <section className="card">
          <h3>Reminder messages</h3>
          <p className="muted small">These words are replaced automatically: {'{parent} {student} {class} {month} {amount} {due_date} {tuition} {phone} {upi}'}</p>
          {Object.entries(TEMPLATE_NAMES).map(([k, n]) => (
            <Field key={k} label={n}><textarea rows={10} {...bind(k)} /></Field>
          ))}
          <button type="button" className="link" onClick={() => setF((x) => ({ ...x, ...DEFAULT_TEMPLATES }))}>Restore the original messages</button>
        </section>
        <div className="actions sticky"><button className="btn" disabled={busy}>Save settings</button></div>
      </form>
    </>
  )
}
