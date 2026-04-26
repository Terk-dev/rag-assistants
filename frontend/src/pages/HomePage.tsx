import React from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '../components/UI'

const HomePage: React.FC = () => {
  const navigate = useNavigate()
  const [scrollY, setScrollY] = React.useState(0)

  React.useEffect(() => {
    const handler = () => setScrollY(window.scrollY)
    window.addEventListener('scroll', handler, { passive: true })
    return () => window.removeEventListener('scroll', handler)
  }, [])

  const gearRotation = scrollY * 0.08

  return (
    <div style={{ minHeight: '100vh', position: 'relative', overflow: 'hidden' }}>

      {/* ── Ambient glow orb ── */}
      <div style={{
        position: 'absolute',
        top: '20%', left: '50%',
        transform: 'translateX(-50%)',
        width: '600px', height: '400px',
        background: 'radial-gradient(ellipse, rgba(255,179,71,0.06) 0%, transparent 70%)',
        pointerEvents: 'none',
        zIndex: 1,
      }} />

      {/* ── Hero Section ── */}
      <section style={{
        position: 'relative', zIndex: 2,
        display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center',
        minHeight: 'calc(100vh - 64px)',
        padding: '4rem 2rem',
        textAlign: 'center',
      }}>

        {/* Mechanical clock badge */}
        <div style={{
          display: 'inline-flex', alignItems: 'center', gap: '8px',
          background: 'rgba(184,115,51,0.1)',
          border: '1px solid rgba(184,115,51,0.3)',
          borderRadius: '100px',
          padding: '6px 18px',
          marginBottom: '2rem',
          fontFamily: 'var(--font-mono)',
          fontSize: '0.72rem',
          letterSpacing: '0.15em',
          textTransform: 'uppercase',
          color: 'var(--copper-light)',
          animation: 'fade-in 0.8s ease 0.1s both',
        }}>
          <span style={{ animation: 'filament-pulse 2s ease infinite', color: 'var(--filament)' }}>⬤</span>
          Motor en funcionamiento · Azure AI Search + GPT-4o
        </div>

        {/* Main heading */}
        <h1 style={{
          fontFamily: 'var(--font-display)',
          fontSize: 'clamp(2.8rem, 7vw, 5.5rem)',
          fontWeight: 900,
          lineHeight: 1.05,
          marginBottom: '1.5rem',
          animation: 'slide-up 0.7s ease 0.2s both',
          maxWidth: '900px',
        }}>
          <span style={{ color: 'var(--text-primary)' }}>El Motor de</span>
          <br />
          <span style={{
            background: 'linear-gradient(135deg, #B87333 0%, #D4AF37 40%, #FFB347 70%, #B87333 100%)',
            backgroundSize: '200% auto',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            animation: 'shimmer 4s linear infinite',
          }}>Asistentes RAG</span>
        </h1>

        {/* Subtitle */}
        <p style={{
          fontFamily: 'var(--font-body)',
          fontSize: 'clamp(1rem, 2vw, 1.2rem)',
          color: 'var(--text-secondary)',
          maxWidth: '620px',
          lineHeight: 1.7,
          marginBottom: '3rem',
          animation: 'slide-up 0.7s ease 0.35s both',
        }}>
          Crea asistentes con personalidad propia, nutrelos con tus documentos
          y conversa con ellos con recuperación vectorial aislada por asistente.
        </p>

        {/* CTA buttons */}
        <div style={{
          display: 'flex', gap: '1rem', flexWrap: 'wrap', justifyContent: 'center',
          animation: 'slide-up 0.7s ease 0.5s both',
        }}>
          <Button size="lg" onClick={() => navigate('/assistants')}>
            ⚙ Comenzar
          </Button>
          <Button size="lg" variant="secondary" onClick={() => document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' })}>
            Ver características
          </Button>
        </div>

        {/* Decorative gear cluster - scroll-reactive */}
        <div style={{
          position: 'absolute',
          right: '5%', top: '15%',
          opacity: 0.18,
          pointerEvents: 'none',
          transition: 'transform 0.1s linear',
        }}>
          <svg width="180" height="180" viewBox="0 0 180 180">
            <g transform={`rotate(${gearRotation}, 90, 90)`}>
              {buildGearPath(90, 90, 60, 15, 13)}
            </g>
            <g transform={`rotate(${-gearRotation * 1.5}, 150, 60)`}>
              {buildGearPath(150, 60, 28, 8, 8)}
            </g>
          </svg>
        </div>

        <div style={{
          position: 'absolute',
          left: '4%', bottom: '20%',
          opacity: 0.13,
          pointerEvents: 'none',
        }}>
          <svg width="140" height="140" viewBox="0 0 140 140">
            <g transform={`rotate(${-gearRotation * 0.7}, 70, 70)`}>
              {buildGearPath(70, 70, 50, 13, 10)}
            </g>
          </svg>
        </div>

        {/* Scroll indicator */}
        <div style={{
          position: 'absolute', bottom: '2rem',
          display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px',
          color: 'var(--text-muted)',
          animation: 'ember-float 2.5s ease infinite',
        }}>
          <span style={{ fontSize: '0.7rem', fontFamily: 'var(--font-mono)', letterSpacing: '0.1em' }}>SCROLL</span>
          <svg width="16" height="24" viewBox="0 0 16 24" fill="none">
            <rect x="1" y="1" width="14" height="22" rx="7" stroke="currentColor" strokeWidth="1.5" />
            <circle cx="8" cy="8" r="2.5" fill="currentColor" style={{ animation: 'ember-float 2s ease infinite' }} />
          </svg>
        </div>
      </section>

      {/* ── Features Section ── */}
      <section id="features" style={{
        position: 'relative', zIndex: 2,
        padding: '6rem 2rem',
        maxWidth: '1100px',
        margin: '0 auto',
      }}>
        <div style={{
          textAlign: 'center', marginBottom: '4rem',
        }}>
          <h2 style={{
            fontFamily: 'var(--font-display)',
            fontSize: 'clamp(1.8rem, 4vw, 2.8rem)',
            color: 'var(--text-primary)',
            marginBottom: '1rem',
          }}>Ingeniería de precisión</h2>
          <div style={{
            width: '80px', height: '2px', margin: '0 auto',
            background: 'linear-gradient(90deg, transparent, var(--gold), transparent)',
          }} />
        </div>

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
          gap: '1.5rem',
        }}>
          {FEATURES.map((f, i) => (
            <FeatureCard key={i} {...f} delay={i * 0.1} />
          ))}
        </div>
      </section>

      {/* ── Architecture Section ── */}
      <section style={{
        position: 'relative', zIndex: 2,
        padding: '4rem 2rem 8rem',
        maxWidth: '900px',
        margin: '0 auto',
        textAlign: 'center',
      }}>
        <h2 style={{
          fontFamily: 'var(--font-display)',
          fontSize: 'clamp(1.6rem, 3.5vw, 2.4rem)',
          marginBottom: '1rem',
        }}>Flujo RAG Aislado</h2>
        <p style={{ color: 'var(--text-secondary)', marginBottom: '2.5rem' }}>
          Cada asistente tiene su propio espacio vectorial. La contaminación entre asistentes es imposible.
        </p>

        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          flexWrap: 'wrap', gap: '0', 
        }}>
          {RAG_STEPS.map((step, i) => (
            <React.Fragment key={i}>
              <div style={{
                background: 'rgba(43,27,17,0.85)',
                border: '1px solid var(--border-metal)',
                borderRadius: 'var(--radius-md)',
                padding: '1rem 1.2rem',
                textAlign: 'center',
                minWidth: '120px',
                backdropFilter: 'blur(8px)',
              }}>
                <div style={{ fontSize: '1.5rem', marginBottom: '0.4rem' }}>{step.icon}</div>
                <div style={{ fontSize: '0.72rem', fontFamily: 'var(--font-mono)', color: 'var(--copper-light)', letterSpacing: '0.08em' }}>{step.label}</div>
              </div>
              {i < RAG_STEPS.length - 1 && (
                <div style={{ color: 'var(--copper-dark)', fontSize: '1.2rem', padding: '0 4px' }}>→</div>
              )}
            </React.Fragment>
          ))}
        </div>
      </section>
    </div>
  )
}

// ── Helpers ────────────────────────────────────────────────────────────────
function buildGearPath(cx: number, cy: number, r: number, teeth: number, innerRatio: number) {
  const innerR = r * 0.62
  const toothH = r * 0.22
  const points: string[] = []
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * Math.PI * 2
    const na = ((i + 0.5) / teeth) * Math.PI * 2
    const ma = ((i + 0.25) / teeth) * Math.PI * 2
    const ma2 = ((i + 0.75) / teeth) * Math.PI * 2
    const ox = cx + Math.cos(a) * innerR
    const oy = cy + Math.sin(a) * innerR
    const tx1 = cx + Math.cos(ma) * (r + toothH)
    const ty1 = cy + Math.sin(ma) * (r + toothH)
    const tx2 = cx + Math.cos(ma2) * (r + toothH)
    const ty2 = cy + Math.sin(ma2) * (r + toothH)
    const ex = cx + Math.cos(na) * innerR
    const ey = cy + Math.sin(na) * innerR
    if (i === 0) points.push(`M ${ox} ${oy}`)
    points.push(`L ${tx1} ${ty1} L ${tx2} ${ty2} L ${ex} ${ey}`)
  }
  points.push('Z')
  return <path d={points.join(' ')} fill="none" stroke="#B87333" strokeWidth="1.5" />
}

interface FeatureCardProps {
  icon: string
  title: string
  description: string
  delay: number
}

const FeatureCard: React.FC<FeatureCardProps> = ({ icon, title, description, delay }) => {
  const [hovered, setHovered] = React.useState(false)
  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        background: hovered ? 'rgba(58,38,24,0.9)' : 'rgba(43,27,17,0.8)',
        border: `1px solid ${hovered ? 'rgba(212,175,55,0.4)' : 'rgba(184,115,51,0.25)'}`,
        borderRadius: 'var(--radius-lg)',
        padding: '2rem',
        backdropFilter: 'blur(12px)',
        transition: 'all 0.3s ease',
        boxShadow: hovered ? '0 8px 32px rgba(0,0,0,0.4), 0 0 0 1px rgba(212,175,55,0.1)' : 'var(--shadow-deep)',
        animation: `slide-up 0.6s ease ${delay}s both`,
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      <div style={{
        position: 'absolute', top: 0, left: 0, right: 0, height: '1px',
        background: hovered
          ? 'linear-gradient(90deg, transparent, rgba(212,175,55,0.5), transparent)'
          : 'linear-gradient(90deg, transparent, rgba(184,115,51,0.2), transparent)',
        transition: 'all 0.3s ease',
      }} />
      <div style={{ fontSize: '2rem', marginBottom: '1rem' }}>{icon}</div>
      <h3 style={{
        fontFamily: 'var(--font-display)',
        fontSize: '1.15rem',
        color: hovered ? 'var(--gold)' : 'var(--text-primary)',
        marginBottom: '0.6rem',
        transition: 'color 0.3s',
      }}>{title}</h3>
      <p style={{
        fontFamily: 'var(--font-body)',
        fontSize: '0.88rem',
        color: 'var(--text-secondary)',
        lineHeight: 1.65,
      }}>{description}</p>
    </div>
  )
}

const FEATURES = [
  {
    icon: '⚙️',
    title: 'Asistentes personalizados',
    description: 'Crea múltiples asistentes, cada uno con sus propias instrucciones de sistema. Comportamientos distintos, espacios vectoriales aislados.',
  },
  {
    icon: '📄',
    title: 'Ingesta multi-formato',
    description: 'Sube PDF, DOCX, PPTX, TXT y Markdown. El motor extrae, fragmenta y vectoriza automáticamente con Azure OpenAI Embeddings.',
  },
  {
    icon: '🔍',
    title: 'Búsqueda híbrida',
    description: 'Vectorial + keyword (BM25) con filtro estricto por assistant_id. Recuperación semántica precisa sin contaminación entre asistentes.',
  },
  {
    icon: '💬',
    title: 'Chat con citas',
    description: 'Respuestas fundamentadas en documentos con referencias exactas. Si no hay evidencia, el asistente lo admite explícitamente.',
  },
  {
    icon: '🧠',
    title: 'Memoria conversacional',
    description: 'El historial persiste en base de datos. Reanuda conversaciones donde las dejaste o inicia un nuevo hilo cuando quieras.',
  },
  {
    icon: '☁️',
    title: 'Azure nativo',
    description: 'Azure OpenAI (GPT-4o + Embeddings), Azure AI Search y Azure Blob Storage. Infraestructura de producción desde el primer día.',
  },
]

const RAG_STEPS = [
  { icon: '💬', label: 'Pregunta' },
  { icon: '🔢', label: 'Embedding' },
  { icon: '🔍', label: 'Search' },
  { icon: '🔒', label: 'Filtro ID' },
  { icon: '📝', label: 'Prompt' },
  { icon: '🤖', label: 'GPT-4o' },
  { icon: '📎', label: 'Citas' },
]

export default HomePage
