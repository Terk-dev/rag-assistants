import React from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
  getAssistant, getDocuments, uploadDocument, deleteDocument,
  getConversations, deleteConversation,
  type Assistant, type Document, type Conversation
} from '../api/client'
import { Button, Badge, Spinner, EmptyState } from '../components/UI'

type Tab = 'chat' | 'documents'

const AssistantDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [assistant, setAssistant] = React.useState<Assistant | null>(null)
  const [tab, setTab] = React.useState<Tab>('chat')
  const [loading, setLoading] = React.useState(true)

  React.useEffect(() => {
    if (!id) return
    getAssistant(id).then(a => { setAssistant(a); setLoading(false) })
  }, [id])

  if (loading) return (
    <div style={{ display: 'flex', justifyContent: 'center', padding: '6rem' }}>
      <Spinner size={40} />
    </div>
  )
  if (!assistant) return <div style={{ padding: '2rem', color: 'var(--text-muted)' }}>Asistente no encontrado.</div>

  return (
    <div style={{ maxWidth: '1100px', margin: '0 auto', padding: '2.5rem 1.5rem', position: 'relative', zIndex: 2 }}>

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '2rem' }}>
        <button
          onClick={() => navigate('/assistants')}
          style={{
            background: 'none', border: '1px solid var(--border-metal)',
            borderRadius: 'var(--radius-sm)', color: 'var(--text-muted)',
            cursor: 'pointer', padding: '6px 12px', fontSize: '0.85rem',
            transition: 'all 0.2s',
          }}
          onMouseEnter={e => e.currentTarget.style.color = 'var(--text-primary)'}
          onMouseLeave={e => e.currentTarget.style.color = 'var(--text-muted)'}
        >← Atrás</button>
        <div>
          <h1 style={{
            fontFamily: 'var(--font-display)',
            fontSize: '1.8rem',
            color: 'var(--gold)',
          }}>{assistant.name}</h1>
          {assistant.description && (
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>{assistant.description}</p>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div style={{
        display: 'flex', gap: '4px',
        background: 'rgba(26,18,9,0.8)',
        border: '1px solid var(--border-metal)',
        borderRadius: 'var(--radius-md)',
        padding: '4px',
        marginBottom: '2rem',
        width: 'fit-content',
      }}>
        {(['chat', 'documents'] as Tab[]).map(t => (
          <button
            key={t}
            onClick={() => setTab(t)}
            style={{
              background: tab === t ? 'rgba(184,115,51,0.2)' : 'transparent',
              border: tab === t ? '1px solid rgba(184,115,51,0.4)' : '1px solid transparent',
              borderRadius: 'var(--radius-sm)',
              color: tab === t ? 'var(--copper-light)' : 'var(--text-muted)',
              cursor: 'pointer',
              padding: '8px 20px',
              fontFamily: 'var(--font-mono)',
              fontSize: '0.78rem',
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
              transition: 'all 0.2s',
            }}
          >
            {t === 'chat' ? '💬 Chat' : '📄 Documentos'}
          </button>
        ))}
      </div>

      {tab === 'chat' && <ChatTab assistantId={assistant.id} />}
      {tab === 'documents' && <DocumentsTab assistantId={assistant.id} />}
    </div>
  )
}

// ── Chat Tab ───────────────────────────────────────────────────────────────
import { sendMessage, getMessages, type ChatMessage, type Source } from '../api/client'

const ChatTab: React.FC<{ assistantId: string }> = ({ assistantId }) => {
  const [conversations, setConversations] = React.useState<Conversation[]>([])
  const [activeConvId, setActiveConvId] = React.useState<string | undefined>()
  const [messages, setMessages] = React.useState<ChatMessage[]>([])
  const [input, setInput] = React.useState('')
  const [sending, setSending] = React.useState(false)
  const messagesEndRef = React.useRef<HTMLDivElement>(null)

  const loadConversations = async () => {
    const convs = await getConversations(assistantId)
    setConversations(convs)
  }

  React.useEffect(() => { loadConversations() }, [assistantId])

  React.useEffect(() => {
    if (activeConvId) {
      getMessages(assistantId, activeConvId).then(setMessages)
    } else {
      setMessages([])
    }
  }, [activeConvId])

  React.useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const handleSend = async () => {
    if (!input.trim() || sending) return
    const text = input.trim()
    setInput('')
    setSending(true)

    // Optimistic user message
    const tempMsg: ChatMessage = {
      id: 'temp-' + Date.now(),
      role: 'user',
      content: text,
      sources: [],
      created_at: new Date().toISOString(),
    }
    setMessages(prev => [...prev, tempMsg])

    try {
      const res = await sendMessage(assistantId, text, activeConvId)
      setActiveConvId(res.conversation_id)
      await loadConversations()
      const updated = await getMessages(assistantId, res.conversation_id)
      setMessages(updated)
    } catch {
      setMessages(prev => [
        ...prev.filter(m => m.id !== tempMsg.id),
        {
          id: 'err-' + Date.now(),
          role: 'assistant' as const,
          content: '⚠️ Error al conectar con el servidor. Comprueba que el backend está en marcha.',
          sources: [],
          created_at: new Date().toISOString(),
        }
      ])
    } finally {
      setSending(false)
    }
  }

  const handleDelConv = async (convId: string, e: React.MouseEvent) => {
    e.stopPropagation()
    await deleteConversation(assistantId, convId)
    if (activeConvId === convId) { setActiveConvId(undefined); setMessages([]) }
    await loadConversations()
  }

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '240px 1fr', gap: '1.25rem', height: 'calc(100vh - 280px)', minHeight: '500px' }}>

      {/* Sidebar: conversations */}
      <div style={{
        background: 'rgba(26,18,9,0.8)',
        border: '1px solid var(--border-metal)',
        borderRadius: 'var(--radius-lg)',
        padding: '1rem',
        display: 'flex', flexDirection: 'column', gap: '6px',
        overflowY: 'auto',
      }}>
        <Button size="sm" variant="secondary" style={{ marginBottom: '0.5rem', width: '100%' }}
          onClick={() => { setActiveConvId(undefined); setMessages([]) }}>
          + Nueva conversación
        </Button>
        {conversations.length === 0 && (
          <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textAlign: 'center', padding: '1rem' }}>Sin conversaciones</p>
        )}
        {conversations.map(conv => (
          <div
            key={conv.id}
            onClick={() => setActiveConvId(conv.id)}
            style={{
              padding: '8px 10px',
              borderRadius: 'var(--radius-sm)',
              cursor: 'pointer',
              background: activeConvId === conv.id ? 'rgba(184,115,51,0.15)' : 'transparent',
              border: `1px solid ${activeConvId === conv.id ? 'rgba(184,115,51,0.35)' : 'transparent'}`,
              transition: 'all 0.2s',
              display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start',
            }}
          >
            <div style={{ flex: 1, overflow: 'hidden' }}>
              <p style={{
                fontSize: '0.78rem', color: 'var(--text-secondary)',
                whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
              }}>{conv.title || 'Conversación'}</p>
              <p style={{ fontSize: '0.65rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                {conv.message_count} mensajes
              </p>
            </div>
            <button onClick={e => handleDelConv(conv.id, e)}
              style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '0.7rem', padding: '2px' }}>✕</button>
          </div>
        ))}
      </div>

      {/* Chat area */}
      <div style={{
        background: 'rgba(26,18,9,0.8)',
        border: '1px solid var(--border-metal)',
        borderRadius: 'var(--radius-lg)',
        display: 'flex', flexDirection: 'column',
        overflow: 'hidden',
      }}>
        {/* Messages */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {messages.length === 0 && (
            <EmptyState icon="💬" title="Inicia una conversación" subtitle="Escribe tu primera pregunta abajo" />
          )}
          {messages.map(msg => (
            <MessageBubble key={msg.id} message={msg} />
          ))}
          {sending && (
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center', color: 'var(--text-muted)', fontSize: '0.8rem' }}>
              <Spinner size={14} />
              <span style={{ fontFamily: 'var(--font-mono)' }}>Procesando…</span>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input */}
        <div style={{
          borderTop: '1px solid var(--border-metal)',
          padding: '1rem 1.5rem',
          display: 'flex', gap: '0.75rem',
        }}>
          <textarea
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend() } }}
            placeholder="Escribe tu pregunta… (Enter para enviar)"
            rows={2}
            style={{
              flex: 1,
              background: 'rgba(43,27,17,0.8)',
              border: '1px solid var(--border-metal)',
              borderRadius: 'var(--radius-sm)',
              padding: '10px 14px',
              color: 'var(--text-primary)',
              fontFamily: 'var(--font-body)',
              fontSize: '0.9rem',
              outline: 'none',
              resize: 'none',
            }}
          />
          <Button onClick={handleSend} loading={sending} disabled={!input.trim()}>
            Enviar
          </Button>
        </div>
      </div>
    </div>
  )
}

const MessageBubble: React.FC<{ message: ChatMessage }> = ({ message }) => {
  const isUser = message.role === 'user'
  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: isUser ? 'flex-end' : 'flex-start',
      gap: '6px',
      animation: 'slide-up 0.3s ease',
    }}>
      <div style={{
        maxWidth: '80%',
        background: isUser
          ? 'linear-gradient(135deg, rgba(184,115,51,0.25), rgba(184,115,51,0.15))'
          : 'rgba(43,27,17,0.85)',
        border: `1px solid ${isUser ? 'rgba(184,115,51,0.4)' : 'rgba(255,255,255,0.06)'}`,
        borderRadius: isUser ? 'var(--radius-md) var(--radius-md) 4px var(--radius-md)' : 'var(--radius-md) var(--radius-md) var(--radius-md) 4px',
        padding: '12px 16px',
        color: 'var(--text-primary)',
        fontSize: '0.9rem',
        lineHeight: 1.65,
        backdropFilter: 'blur(8px)',
        whiteSpace: 'pre-wrap',
      }}>
        {message.content}
      </div>

      {/* Sources */}
      {!isUser && message.sources && message.sources.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', maxWidth: '80%' }}>
          {message.sources.map((s: Source, i: number) => (
            <div key={i} style={{
              background: 'rgba(212,175,55,0.08)',
              border: '1px solid rgba(212,175,55,0.2)',
              borderRadius: 'var(--radius-sm)',
              padding: '4px 10px',
              fontSize: '0.68rem',
              fontFamily: 'var(--font-mono)',
              color: 'var(--gold)',
              display: 'flex', alignItems: 'center', gap: '4px',
            }}>
              📎 {s.document_name} · frag. {s.chunk_index}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// ── Documents Tab ──────────────────────────────────────────────────────────
import { toggleDocument, getDocumentPreview, type DocumentPreview } from '../api/client'

const DocumentsTab: React.FC<{ assistantId: string }> = ({ assistantId }) => {
  const [docs, setDocs] = React.useState<Document[]>([])
  const [loading, setLoading] = React.useState(true)
  const [uploading, setUploading] = React.useState(false)
  const [preview, setPreview] = React.useState<DocumentPreview | null>(null)
  const [previewLoading, setPreviewLoading] = React.useState(false)
  const fileRef = React.useRef<HTMLInputElement>(null)

  const load = async () => {
    setLoading(true)
    try { setDocs(await getDocuments(assistantId)) } finally { setLoading(false) }
  }

  React.useEffect(() => { load() }, [assistantId])

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (!files || files.length === 0) return
    setUploading(true)
    try {
      for (const file of Array.from(files)) {
        await uploadDocument(assistantId, file)
      }
      await load()
    } finally {
      setUploading(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  const handleDelete = async (docId: string, name: string) => {
    if (!confirm(`¿Eliminar "${name}" y todos sus fragmentos del índice?`)) return
    try {
      await deleteDocument(assistantId, docId)
      await load()
    } catch (err) {
      alert(`Error al eliminar: ${err instanceof Error ? err.message : 'Error desconocido'}`)
    }
  }

  const handleToggle = async (doc: Document) => {
    try {
      const updated = await toggleDocument(assistantId, doc.id, !doc.is_enabled)
      setDocs(prev => prev.map(d => d.id === updated.id ? updated : d))
    } catch (err) {
      alert(`Error al cambiar estado: ${err instanceof Error ? err.message : 'Error desconocido'}`)
    }
  }

  const handlePreview = async (doc: Document) => {
    setPreviewLoading(true)
    setPreview(null)
    try {
      const data = await getDocumentPreview(assistantId, doc.id)
      setPreview(data)
    } catch (err) {
      alert(`Error al cargar preview: ${err instanceof Error ? err.message : 'Error desconocido'}`)
    } finally {
      setPreviewLoading(false)
    }
  }

  const EXT_ICONS: Record<string, string> = { pdf: '📕', docx: '📘', pptx: '📙', txt: '📄', md: '📝' }
  const enabledCount = docs.filter(d => d.is_enabled).length

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
          {docs.length} documento{docs.length !== 1 ? 's' : ''} · <span style={{ color: 'var(--gold)' }}>{enabledCount} activo{enabledCount !== 1 ? 's' : ''} en RAG</span>
        </p>
        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
          {uploading && <Spinner size={18} />}
          <input ref={fileRef} type="file" multiple accept=".pdf,.docx,.pptx,.txt,.md"
            onChange={handleUpload} style={{ display: 'none' }} />
          <Button onClick={() => fileRef.current?.click()} loading={uploading}>
            ↑ Subir documentos
          </Button>
        </div>
      </div>

      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '3rem' }}><Spinner size={30} /></div>
      ) : docs.length === 0 ? (
        <EmptyState icon="📄" title="Sin documentos" subtitle="Sube archivos PDF, DOCX, PPTX, TXT o Markdown" />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {docs.map(doc => (
            <div key={doc.id} style={{
              background: doc.is_enabled ? 'rgba(43,27,17,0.8)' : 'rgba(26,18,9,0.6)',
              border: `1px solid ${doc.is_enabled ? 'var(--border-metal)' : 'rgba(255,255,255,0.05)'}`,
              borderRadius: 'var(--radius-md)',
              padding: '1rem 1.25rem',
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              backdropFilter: 'blur(8px)',
              animation: 'fade-in 0.3s ease',
              opacity: doc.is_enabled ? 1 : 0.6,
              transition: 'all 0.2s',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <span style={{ fontSize: '1.5rem' }}>{EXT_ICONS[doc.file_type] || '📄'}</span>
                <div>
                  <p style={{ fontSize: '0.9rem', color: 'var(--text-primary)', fontWeight: 500 }}>{doc.original_filename}</p>
                  <div style={{ display: 'flex', gap: '8px', marginTop: '3px' }}>
                    <Badge color="copper">{doc.file_type.toUpperCase()}</Badge>
                    <Badge color="gold">{doc.chunk_count} fragmentos</Badge>
                    {doc.is_enabled
                      ? <Badge color="gold">● Activo</Badge>
                      : <Badge color="copper">○ Inactivo</Badge>}
                  </div>
                </div>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <Button size="sm" variant="secondary" onClick={() => handlePreview(doc)}>
                  Vista previa
                </Button>
                <Button
                  size="sm"
                  variant={doc.is_enabled ? 'secondary' : 'primary'}
                  onClick={() => handleToggle(doc)}
                >
                  {doc.is_enabled ? 'Desactivar' : 'Activar'}
                </Button>
                <Button size="sm" variant="danger" onClick={() => handleDelete(doc.id, doc.original_filename)}>
                  Eliminar
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Preview modal */}
      {(preview || previewLoading) && (
        <div
          onClick={() => setPreview(null)}
          style={{
            position: 'fixed', inset: 0, zIndex: 1000,
            background: 'rgba(0,0,0,0.75)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            padding: '2rem',
          }}
        >
          <div
            onClick={e => e.stopPropagation()}
            style={{
              background: 'var(--bg-card, #1a1209)',
              border: '1px solid var(--border-metal)',
              borderRadius: 'var(--radius-lg)',
              width: '100%', maxWidth: '780px',
              maxHeight: '80vh',
              display: 'flex', flexDirection: 'column',
              overflow: 'hidden',
            }}
          >
            <div style={{
              padding: '1rem 1.5rem',
              borderBottom: '1px solid var(--border-metal)',
              display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            }}>
              <div>
                <p style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: '0.95rem' }}>
                  {preview?.filename ?? '…'}
                </p>
                {preview && (
                  <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', marginTop: '2px' }}>
                    {preview.chunk_count} fragmentos indexados
                  </p>
                )}
              </div>
              <button
                onClick={() => setPreview(null)}
                style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '1.2rem' }}
              >✕</button>
            </div>
            <div style={{ flex: 1, overflowY: 'auto', padding: '1.5rem' }}>
              {previewLoading ? (
                <div style={{ display: 'flex', justifyContent: 'center', padding: '3rem' }}>
                  <Spinner size={30} />
                </div>
              ) : (
                <pre style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.78rem',
                  color: 'var(--text-secondary)',
                  whiteSpace: 'pre-wrap',
                  wordBreak: 'break-word',
                  margin: 0,
                  lineHeight: 1.7,
                }}>
                  {preview?.content}
                </pre>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default AssistantDetailPage
