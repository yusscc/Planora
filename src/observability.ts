export type DiagnosticEvent = {
  id: string
  level: 'error' | 'warning'
  message: string
  context?: string
  createdAt: string
}

const STORAGE_KEY = 'planora.diagnostics.v1'
const MAX_EVENTS = 25

export function captureDiagnostic(level: DiagnosticEvent['level'], message: string, context?: string) {
  const event: DiagnosticEvent = {
    id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    level,
    message: message.slice(0, 500),
    context: context?.slice(0, 500),
    createdAt: new Date().toISOString(),
  }
  try {
    const current = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]') as DiagnosticEvent[]
    localStorage.setItem(STORAGE_KEY, JSON.stringify([event, ...current].slice(0, MAX_EVENTS)))
  } catch {
    // Diagnostics must never interrupt the product workflow.
  }
  return event
}

export function installGlobalDiagnostics() {
  window.addEventListener('error', event => captureDiagnostic('error', event.message, event.filename))
  window.addEventListener('unhandledrejection', event => captureDiagnostic('error', event.reason instanceof Error ? event.reason.message : String(event.reason), 'unhandled promise rejection'))
}
