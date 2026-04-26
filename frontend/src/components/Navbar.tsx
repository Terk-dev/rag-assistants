import React from 'react'
import { NavLink, useNavigate } from 'react-router-dom'

const GearIcon: React.FC<{ size?: number; spin?: boolean }> = ({ size = 20, spin = false }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
    style={spin ? { animation: 'gear-spin 4s linear infinite' } : undefined}>
    <path d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z" stroke="currentColor" strokeWidth="1.5"/>
    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"
      stroke="currentColor" strokeWidth="1.5"/>
  </svg>
)

const Navbar: React.FC = () => {
  const navigate = useNavigate()

  const navStyle: React.CSSProperties = {
    position: 'sticky',
    top: 0,
    zIndex: 100,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '0 2rem',
    height: '64px',
    background: 'rgba(26, 18, 9, 0.92)',
    backdropFilter: 'blur(12px)',
    borderBottom: '1px solid rgba(184, 115, 51, 0.3)',
    boxShadow: '0 4px 24px rgba(0,0,0,0.5), inset 0 -1px 0 rgba(212, 175, 55, 0.15)',
  }

  const logoStyle: React.CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    cursor: 'pointer',
    fontFamily: 'var(--font-display)',
    fontSize: '1.4rem',
    fontWeight: 700,
    color: 'var(--gold)',
    textShadow: '0 0 20px rgba(212,175,55,0.4)',
    letterSpacing: '0.02em',
  }

  const navLinksStyle: React.CSSProperties = {
    display: 'flex',
    gap: '8px',
    alignItems: 'center',
  }

  return (
    <nav style={navStyle}>
      <div style={logoStyle} onClick={() => navigate('/')}>
        <GearIcon size={26} spin />
        <span>Cogsworth</span>
        <span style={{
          fontSize: '0.65rem',
          fontFamily: 'var(--font-mono)',
          color: 'var(--copper)',
          letterSpacing: '0.15em',
          marginTop: '2px',
          fontWeight: 400,
        }}>RAG ENGINE</span>
      </div>

      <div style={navLinksStyle}>
        {[
          { to: '/', label: 'Inicio' },
          { to: '/assistants', label: 'Asistentes' },
        ].map(({ to, label }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            style={({ isActive }) => ({
              fontFamily: 'var(--font-body)',
              fontWeight: 500,
              fontSize: '0.85rem',
              letterSpacing: '0.06em',
              textTransform: 'uppercase' as const,
              padding: '6px 16px',
              borderRadius: 'var(--radius-sm)',
              border: isActive
                ? '1px solid rgba(212,175,55,0.5)'
                : '1px solid transparent',
              background: isActive
                ? 'rgba(212,175,55,0.08)'
                : 'transparent',
              color: isActive ? 'var(--gold)' : 'var(--text-secondary)',
              transition: 'all 0.2s ease',
              textDecoration: 'none',
            })}
          >
            {label}
          </NavLink>
        ))}
      </div>
    </nav>
  )
}

export default Navbar
