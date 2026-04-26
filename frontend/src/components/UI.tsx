import React from 'react'

// ── Glassmorphism Card ─────────────────────────────────────────────────────
interface CardProps {
  children: React.ReactNode
  style?: React.CSSProperties
  onClick?: () => void
  hoverable?: boolean
}

export const Card: React.FC<CardProps> = ({ children, style, onClick, hoverable }) => {
  const [hovered, setHovered] = React.useState(false)

  return (
    <div
      onClick={onClick}
      onMouseEnter={() => hoverable && setHovered(true)}
      onMouseLeave={() => hoverable && setHovered(false)}
      style={{
        background: hovered ? 'var(--bg-card-hover)' : 'var(--bg-card)',
        backdropFilter: 'blur(16px)',
        border: `1px solid ${hovered ? 'rgba(212,175,55,0.45)' : 'var(--border-metal)'}`,
        borderRadius: 'var(--radius-lg)',
        padding: '1.5rem',
        boxShadow: hovered
          ? '0 8px 40px rgba(0,0,0,0.5), 0 0 0 1px rgba(212,175,55,0.15), inset 0 1px 0 rgba(212,175,55,0.1)'
          : 'var(--shadow-deep)',
        transition: 'all 0.25s ease',
        cursor: onClick ? 'pointer' : 'default',
        position: 'relative',
        overflow: 'hidden',
        ...style,
      }}
    >
      {/* Top shimmer line */}
      <div style={{
        position: 'absolute',
        top: 0, left: 0, right: 0,
        height: '1px',
        background: 'linear-gradient(90deg, transparent, rgba(212,175,55,0.4), transparent)',
      }} />
      {children}
    </div>
  )
}

// ── Steampunk Button ───────────────────────────────────────────────────────
interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost'
  size?: 'sm' | 'md' | 'lg'
  children: React.ReactNode
  loading?: boolean
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary', size = 'md', children, loading, style, disabled, ...props
}) => {
  const [hovered, setHovered] = React.useState(false)

  const sizeMap = {
    sm: { padding: '6px 14px', fontSize: '0.78rem' },
    md: { padding: '10px 22px', fontSize: '0.85rem' },
    lg: { padding: '13px 28px', fontSize: '0.95rem' },
  }

  const variantMap = {
    primary: {
      background: hovered
        ? 'linear-gradient(135deg, #C9903A 0%, #D4AF37 50%, #B87333 100%)'
        : 'linear-gradient(135deg, #B87333 0%, #C9A84C 50%, #9A6A28 100%)',
      color: '#1A1209',
      border: '1px solid rgba(212,175,55,0.6)',
      boxShadow: hovered
        ? '0 0 20px rgba(212,175,55,0.4), 0 4px 16px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.15)'
        : '0 2px 12px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.1)',
    },
    secondary: {
      background: hovered ? 'rgba(184,115,51,0.15)' : 'rgba(184,115,51,0.08)',
      color: 'var(--copper-light)',
      border: '1px solid rgba(184,115,51,0.4)',
      boxShadow: hovered ? '0 0 12px rgba(184,115,51,0.2)' : 'none',
    },
    danger: {
      background: hovered ? 'rgba(226,114,91,0.2)' : 'rgba(226,114,91,0.1)',
      color: '#E2725B',
      border: '1px solid rgba(226,114,91,0.35)',
      boxShadow: hovered ? '0 0 12px rgba(226,114,91,0.2)' : 'none',
    },
    ghost: {
      background: 'transparent',
      color: 'var(--text-secondary)',
      border: '1px solid transparent',
      boxShadow: 'none',
    },
  }

  const v = variantMap[variant]
  const s = sizeMap[size]

  return (
    <button
      {...props}
      disabled={disabled || loading}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        ...s,
        ...v,
        fontFamily: 'var(--font-body)',
        fontWeight: 600,
        letterSpacing: '0.06em',
        textTransform: 'uppercase',
        borderRadius: 'var(--radius-sm)',
        cursor: disabled || loading ? 'not-allowed' : 'pointer',
        transition: 'all 0.2s ease',
        display: 'inline-flex',
        alignItems: 'center',
        gap: '8px',
        opacity: disabled ? 0.5 : 1,
        ...style,
      }}
    >
      {loading ? <Spinner size={14} /> : null}
      {children}
    </button>
  )
}

// ── Input ──────────────────────────────────────────────────────────────────
interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: string
}

export const Input: React.FC<InputProps> = ({ label, error, style, ...props }) => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
    {label && (
      <label style={{
        fontFamily: 'var(--font-mono)',
        fontSize: '0.72rem',
        letterSpacing: '0.1em',
        textTransform: 'uppercase',
        color: 'var(--copper-light)',
      }}>{label}</label>
    )}
    <input
      {...props}
      style={{
        background: 'rgba(26,18,9,0.8)',
        border: `1px solid ${error ? 'rgba(226,114,91,0.5)' : 'var(--border-metal)'}`,
        borderRadius: 'var(--radius-sm)',
        padding: '10px 14px',
        color: 'var(--text-primary)',
        fontFamily: 'var(--font-body)',
        fontSize: '0.9rem',
        outline: 'none',
        transition: 'border-color 0.2s ease, box-shadow 0.2s ease',
        width: '100%',
        ...style,
      }}
      onFocus={e => {
        e.currentTarget.style.borderColor = 'rgba(212,175,55,0.5)'
        e.currentTarget.style.boxShadow = '0 0 0 3px rgba(212,175,55,0.08)'
      }}
      onBlur={e => {
        e.currentTarget.style.borderColor = error ? 'rgba(226,114,91,0.5)' : 'var(--border-metal)'
        e.currentTarget.style.boxShadow = 'none'
      }}
    />
    {error && <span style={{ fontSize: '0.75rem', color: '#E2725B' }}>{error}</span>}
  </div>
)

// ── Textarea ───────────────────────────────────────────────────────────────
interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string
}

export const Textarea: React.FC<TextareaProps> = ({ label, style, ...props }) => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
    {label && (
      <label style={{
        fontFamily: 'var(--font-mono)',
        fontSize: '0.72rem',
        letterSpacing: '0.1em',
        textTransform: 'uppercase',
        color: 'var(--copper-light)',
      }}>{label}</label>
    )}
    <textarea
      {...props}
      style={{
        background: 'rgba(26,18,9,0.8)',
        border: '1px solid var(--border-metal)',
        borderRadius: 'var(--radius-sm)',
        padding: '10px 14px',
        color: 'var(--text-primary)',
        fontFamily: 'var(--font-body)',
        fontSize: '0.9rem',
        outline: 'none',
        resize: 'vertical',
        minHeight: '100px',
        transition: 'border-color 0.2s, box-shadow 0.2s',
        width: '100%',
        ...style,
      }}
      onFocus={e => {
        e.currentTarget.style.borderColor = 'rgba(212,175,55,0.5)'
        e.currentTarget.style.boxShadow = '0 0 0 3px rgba(212,175,55,0.08)'
      }}
      onBlur={e => {
        e.currentTarget.style.borderColor = 'var(--border-metal)'
        e.currentTarget.style.boxShadow = 'none'
      }}
    />
  </div>
)

// ── Spinner ────────────────────────────────────────────────────────────────
export const Spinner: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
    style={{ animation: 'gear-spin 0.8s linear infinite' }}>
    <circle cx="12" cy="12" r="10" stroke="rgba(184,115,51,0.3)" strokeWidth="2.5" />
    <path d="M12 2a10 10 0 0 1 10 10" stroke="var(--copper)" strokeWidth="2.5" strokeLinecap="round" />
  </svg>
)

// ── Badge ──────────────────────────────────────────────────────────────────
export const Badge: React.FC<{ children: React.ReactNode; color?: string }> = ({ children, color = 'copper' }) => {
  const colors: Record<string, { bg: string; text: string; border: string }> = {
    copper: { bg: 'rgba(184,115,51,0.15)', text: 'var(--copper-light)', border: 'rgba(184,115,51,0.3)' },
    gold:   { bg: 'rgba(212,175,55,0.15)', text: 'var(--gold)',          border: 'rgba(212,175,55,0.3)' },
    green:  { bg: 'rgba(80,160,80,0.15)',  text: '#6FCF97',              border: 'rgba(80,160,80,0.3)'  },
  }
  const c = colors[color] || colors.copper

  return (
    <span style={{
      background: c.bg,
      color: c.text,
      border: `1px solid ${c.border}`,
      borderRadius: '4px',
      padding: '2px 8px',
      fontSize: '0.7rem',
      fontFamily: 'var(--font-mono)',
      letterSpacing: '0.08em',
      textTransform: 'uppercase',
    }}>{children}</span>
  )
}

// ── Modal ──────────────────────────────────────────────────────────────────
interface ModalProps {
  open: boolean
  onClose: () => void
  title: string
  children: React.ReactNode
}

export const Modal: React.FC<ModalProps> = ({ open, onClose, title, children }) => {
  if (!open) return null

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed', inset: 0, zIndex: 1000,
        background: 'rgba(10,6,3,0.75)',
        backdropFilter: 'blur(6px)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        padding: '1rem',
        animation: 'fade-in 0.2s ease',
      }}
    >
      <div
        onClick={e => e.stopPropagation()}
        style={{
          background: 'rgba(35, 24, 16, 0.97)',
          border: '1px solid var(--border-gold)',
          borderRadius: 'var(--radius-xl)',
          padding: '2rem',
          width: '100%',
          maxWidth: '540px',
          boxShadow: '0 24px 80px rgba(0,0,0,0.7), 0 0 0 1px rgba(212,175,55,0.08)',
          animation: 'slide-up 0.3s ease',
          position: 'relative',
        }}
      >
        {/* Top border glow */}
        <div style={{
          position: 'absolute', top: 0, left: '10%', right: '10%',
          height: '1px',
          background: 'linear-gradient(90deg, transparent, rgba(212,175,55,0.6), transparent)',
        }} />

        <div style={{
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          marginBottom: '1.5rem',
        }}>
          <h3 style={{
            fontFamily: 'var(--font-display)',
            fontSize: '1.3rem',
            color: 'var(--gold)',
          }}>{title}</h3>
          <button
            onClick={onClose}
            style={{
              background: 'none', border: 'none', color: 'var(--text-muted)',
              cursor: 'pointer', fontSize: '1.4rem', lineHeight: 1,
              transition: 'color 0.2s',
            }}
            onMouseEnter={e => e.currentTarget.style.color = 'var(--text-primary)'}
            onMouseLeave={e => e.currentTarget.style.color = 'var(--text-muted)'}
          >✕</button>
        </div>

        {children}
      </div>
    </div>
  )
}

// ── Divider ────────────────────────────────────────────────────────────────
export const Divider: React.FC = () => (
  <div style={{
    height: '1px',
    background: 'linear-gradient(90deg, transparent, var(--border-metal), transparent)',
    margin: '1rem 0',
  }} />
)

// ── Empty State ────────────────────────────────────────────────────────────
export const EmptyState: React.FC<{ icon: string; title: string; subtitle?: string }> = ({ icon, title, subtitle }) => (
  <div style={{
    textAlign: 'center', padding: '4rem 2rem',
    color: 'var(--text-muted)',
  }}>
    <div style={{ fontSize: '3rem', marginBottom: '1rem', opacity: 0.4 }}>{icon}</div>
    <p style={{ fontFamily: 'var(--font-display)', fontSize: '1.1rem', color: 'var(--text-secondary)', marginBottom: '0.4rem' }}>{title}</p>
    {subtitle && <p style={{ fontSize: '0.85rem' }}>{subtitle}</p>}
  </div>
)
