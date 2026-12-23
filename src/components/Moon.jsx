import { useId } from 'react'

/** A moon that fills with light: 0 = new moon, 1 = full moon. */
export function Moon({ value = 1, size = 22, title }) {
  const id = useId()
  const v = Math.max(0, Math.min(1, value))
  const rx = Math.abs(1 - 2 * v) * 10
  // lit part: right half-circle plus an elliptical terminator
  const lit = `M12 2 A10 10 0 0 1 12 22 A${rx} 10 0 0 ${v > 0.5 ? 1 : 0} 12 2 Z`
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" role="img" aria-labelledby={id} className="moon">
      <title id={id}>{title || `${Math.round(v * 100)}%`}</title>
      <circle cx="12" cy="12" r="10" fill="var(--moon-dark)" />
      {v > 0 && <path d={lit} fill="var(--moon)" />}
      <circle cx="12" cy="12" r="10" fill="none" stroke="var(--moon-edge)" strokeWidth="1" />
    </svg>
  )
}

export function Brand({ name = 'Moonlit Minds' }) {
  return (
    <span className="brand">
      <svg width="34" height="34" viewBox="0 0 32 32" aria-hidden="true">
        <circle cx="16" cy="16" r="15" fill="#4B4FA6" />
        <path d="M20 6a11 11 0 1 0 6 17A10 10 0 0 1 20 6z" fill="#F2C96D" />
      </svg>
      <span>{name}</span>
    </span>
  )
}
