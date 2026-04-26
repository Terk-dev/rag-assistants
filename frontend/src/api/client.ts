import axios from 'axios'

const api = axios.create({ baseURL: '' })

// ── Types ──────────────────────────────────────────────────────────────────
export interface Assistant {
  id: string
  name: string
  description?: string
  instructions: string
  created_at: string
}

export interface Document {
  id: string
  assistant_id: string
  original_filename: string
  file_type: string
  chunk_count: number
  is_enabled: boolean
  blob_url: string | null
  created_at: string
}

export interface DocumentPreview {
  document_id: string
  filename: string
  content: string
  chunk_count: number
}

export interface Source {
  document_name: string
  chunk_index: number
  content_preview: string
}

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  sources: Source[]
  created_at: string
}

export interface Conversation {
  id: string
  assistant_id: string
  title?: string
  created_at: string
  message_count: number
}

export interface ChatResponse {
  conversation_id: string
  message_id: string
  answer: string
  sources: Source[]
}

// ── Assistants ─────────────────────────────────────────────────────────────
export const getAssistants = () =>
  api.get<Assistant[]>('/api/assistants/').then(r => r.data)

export const getAssistant = (id: string) =>
  api.get<Assistant>(`/api/assistants/${id}`).then(r => r.data)

export const createAssistant = (data: Omit<Assistant, 'id' | 'created_at'>) =>
  api.post<Assistant>('/api/assistants/', data).then(r => r.data)

export const updateAssistant = (id: string, data: Partial<Assistant>) =>
  api.put<Assistant>(`/api/assistants/${id}`, data).then(r => r.data)

export const deleteAssistant = (id: string) =>
  api.delete(`/api/assistants/${id}`)

// ── Documents ──────────────────────────────────────────────────────────────
export const getDocuments = (assistantId: string) =>
  api.get<Document[]>(`/api/assistants/${assistantId}/documents`).then(r => r.data)

export const uploadDocument = (assistantId: string, file: File) => {
  const form = new FormData()
  form.append('file', file)
  return api.post<Document>(`/api/assistants/${assistantId}/documents`, form, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }).then(r => r.data)
}

export const deleteDocument = (assistantId: string, documentId: string) =>
  api.delete(`/api/assistants/${assistantId}/documents/${documentId}`)

export const toggleDocument = (assistantId: string, documentId: string, isEnabled: boolean) =>
  api.patch<Document>(`/api/assistants/${assistantId}/documents/${documentId}`, { is_enabled: isEnabled }).then(r => r.data)

export const getDocumentPreview = (assistantId: string, documentId: string) =>
  api.get<DocumentPreview>(`/api/assistants/${assistantId}/documents/${documentId}/preview`).then(r => r.data)

// ── Chat ───────────────────────────────────────────────────────────────────
export const sendMessage = (assistantId: string, message: string, conversationId?: string) =>
  api.post<ChatResponse>(`/api/chat/${assistantId}`, { message, conversation_id: conversationId }).then(r => r.data)

export const getConversations = (assistantId: string) =>
  api.get<Conversation[]>(`/api/chat/${assistantId}/conversations`).then(r => r.data)

export const getMessages = (assistantId: string, conversationId: string) =>
  api.get<ChatMessage[]>(`/api/chat/${assistantId}/conversations/${conversationId}/messages`).then(r => r.data)

export const deleteConversation = (assistantId: string, conversationId: string) =>
  api.delete(`/api/chat/${assistantId}/conversations/${conversationId}`)
