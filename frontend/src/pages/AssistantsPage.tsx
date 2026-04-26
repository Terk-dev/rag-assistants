import React from 'react'
import { useNavigate } from 'react-router-dom'
import {
  getAssistants, createAssistant, updateAssistant, deleteAssistant,
  type Assistant
} from '../api/client'
import { Card, Button, Input, Textarea, Modal, Badge, Spinner, EmptyState, Divider } from '../components/UI'

const AssistantsPage: React.FC = () => {
  const navigate = useNavigate()
  const [assistants, setAssistants] = React.useState<Assistant[]>([])
  const [loading, setLoading] = React.useState(true)
  const [modalOpen, setModalOpen] = React.useState(false)
  const [editTarget, setEditTarget] = React.useState<Assistant | null>(null)
  const [saving, setSaving] = React.useState(false)
  const [form, setForm] = React.useState({ name: '', description: '', instructions: '' })

  const load = async () => {
    setLoading(true)
    try { setAssistants(await getAssistants()) } finally { setLoading(false) }
  }

  React.useEffect(() => { load() }, [])

  const openCreate = () => {
    setEditTarget(null)
    setForm({ name: '', description: '', instructions: '' })
    setModalOpen(true)
  }

  const openEdit = (a: Assistant, e: React.MouseEvent) => {
    e.stopPropagation()
    setEditTarget(a)
    setForm({ name: a.name, description: a.description || '', instructions: a.instructions })
    setModalOpen(true)
  }

  const handleSave = async () => {
    if (!form.name.trim() || !form.instructions.trim()) return
    setSaving(true)
    try {
      if (editTarget) {
        await updateAssistant(editTarget.id, form)
      } else {
        await createAssistant(form)
      }
      setModalOpen(false)
      await load()
    } finally { setSaving(false) }
  }

  const handleDelete = async (a: Assistant, e: React.MouseEvent) => {
    e.stopPropagation()
    if (!confirm(`¿Eliminar el asistente "${a.name}"? Se borrarán todos sus documentos y conversaciones.`)) return
    await deleteAssistant(a.id)
    await load()
  }

  return (
    <div style={{ maxWidth: '1100px', margin: '0 auto', padding: '2.5rem 1.5rem', position: 'relative', zIndex: 2 }}>

      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '2.5rem' }}>
        <div>
          <h1 style={{
            fontFamily: 'var(--font-display)',
            fontSize: 'clamp(1.8rem, 4vw, 2.6rem)',
            marginBottom: '0.4rem',
          }}>
            Cámara de Asistentes
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            Gestiona tus motores de conocimiento artificiales
          </p>
        </div>
        <Button onClick={openCreate}>
          + Nuevo asistente
        </Button>
      </div>

      {/* Divider */}
      <Divider />

      {/* List */}
      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '5rem' }}>
          <Spinner size={36} />
        </div>
      ) : assistants.length === 0 ? (
        <EmptyState
          icon="⚙️"
          title="Sin asistentes aún"
          subtitle="Crea tu primer asistente para comenzar"
        />
      ) : (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
          gap: '1.25rem',
          marginTop: '1.5rem',
        }}>
          {assistants.map((a, i) => (
            <AssistantCard
              key={a.id}
              assistant={a}
              index={i}
              onClick={() => navigate(`/assistants/${a.id}`)}
              onEdit={openEdit}
              onDelete={handleDelete}
            />
          ))}
        </div>
      )}

      {/* Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editTarget ? 'Editar Asistente' : 'Nuevo Asistente'}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem' }}>
          <Input
            label="Nombre"
            value={form.name}
            onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
            placeholder="ej. Asistente Legal, Soporte Técnico…"
          />
          <Input
            label="Descripción (opcional)"
            value={form.description}
            onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
            placeholder="Breve descripción del propósito…"
          />
          <Textarea
            label="Instrucciones del sistema"
            value={form.instructions}
            onChange={e => setForm(f => ({ ...f, instructions: e.target.value }))}
            placeholder="Eres un asistente experto en… Responde siempre en…"
            style={{ minHeight: '130px' }}
          />
          <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', marginTop: '0.5rem' }}>
            <Button variant="ghost" onClick={() => setModalOpen(false)}>Cancelar</Button>
            <Button onClick={handleSave} loading={saving} disabled={!form.name || !form.instructions}>
              {editTarget ? 'Guardar cambios' : 'Crear asistente'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}

interface AssistantCardProps {
  assistant: Assistant
  index: number
  onClick: () => void
  onEdit: (a: Assistant, e: React.MouseEvent) => void
  onDelete: (a: Assistant, e: React.MouseEvent) => void
}

const AssistantCard: React.FC<AssistantCardProps> = ({ assistant, index, onClick, onEdit, onDelete }) => {
  const [hovered, setHovered] = React.useState(false)

  return (
    <div
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        background: hovered ? 'rgba(58,38,24,0.92)' : 'rgba(43,27,17,0.85)',
        border: `1px solid ${hovered ? 'rgba(212,175,55,0.45)' : 'rgba(184,115,51,0.3)'}`,
        borderRadius: 'var(--radius-lg)',
        padding: '1.5rem',
        cursor: 'pointer',
        transition: 'all 0.25s ease',
        boxShadow: hovered ? '0 8px 32px rgba(0,0,0,0.5), 0 0 0 1px rgba(212,175,55,0.08)' : 'var(--shadow-deep)',
        backdropFilter: 'blur(12px)',
        animation: `slide-up 0.5s ease ${index * 0.07}s both`,
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* Top glow line */}
      <div style={{
        position: 'absolute', top: 0, left: 0, right: 0, height: '1px',
        background: hovered
          ? 'linear-gradient(90deg, transparent, rgba(212,175,55,0.5), transparent)'
          : 'linear-gradient(90deg, transparent, rgba(184,115,51,0.2), transparent)',
        transition: 'all 0.3s',
      }} />

      {/* Icon + name */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{
            width: '40px', height: '40px',
            background: 'rgba(184,115,51,0.15)',
            border: '1px solid rgba(184,115,51,0.3)',
            borderRadius: 'var(--radius-sm)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: '1.2rem',
          }}>⚙</div>
          <h3 style={{
            fontFamily: 'var(--font-display)',
            fontSize: '1.1rem',
            color: hovered ? 'var(--gold)' : 'var(--text-primary)',
            transition: 'color 0.25s',
          }}>{assistant.name}</h3>
        </div>
        <Badge color="copper">Activo</Badge>
      </div>

      {/* Description */}
      {assistant.description && (
        <p style={{
          fontSize: '0.85rem',
          color: 'var(--text-secondary)',
          marginBottom: '0.75rem',
          lineHeight: 1.5,
          display: '-webkit-box',
          WebkitLineClamp: 2,
          WebkitBoxOrient: 'vertical',
          overflow: 'hidden',
        }}>{assistant.description}</p>
      )}

      {/* Instructions preview */}
      <p style={{
        fontSize: '0.78rem',
        color: 'var(--text-muted)',
        fontFamily: 'var(--font-mono)',
        borderLeft: '2px solid rgba(184,115,51,0.3)',
        paddingLeft: '8px',
        marginBottom: '1rem',
        display: '-webkit-box',
        WebkitLineClamp: 2,
        WebkitBoxOrient: 'vertical',
        overflow: 'hidden',
      }}>{assistant.instructions}</p>

      {/* Actions */}
      <div style={{
        display: 'flex', gap: '0.5rem',
        borderTop: '1px solid rgba(184,115,51,0.15)',
        paddingTop: '0.75rem',
      }}>
        <Button size="sm" style={{ flex: 1 }}>
          💬 Chat
        </Button>
        <Button size="sm" variant="secondary" onClick={e => onEdit(assistant, e)}>
          ✏
        </Button>
        <Button size="sm" variant="danger" onClick={e => onDelete(assistant, e)}>
          🗑
        </Button>
      </div>
    </div>
  )
}

export default AssistantsPage
