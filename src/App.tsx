import { createContext, useContext, useEffect, useMemo, useRef, useState, type CSSProperties, type DragEvent, type FormEvent, type ReactNode } from 'react'
import {
  AlertTriangle, ArrowUpRight, BarChart3, Bell, CalendarDays, Check, CheckCircle2, ChevronDown, ChevronLeft, ChevronRight, ChevronsUp, Equal,
  CircleDot, Clock3, Download, FolderKanban, KeyRound, Layers3, LayoutDashboard, ListChecks, LogOut, Menu, MessageSquare,
  Palette, Paperclip, Plus, Search, Send, Settings, Trash2, Upload, UserPlus, UserRound, Users, X,
} from 'lucide-react'
import { accountFor, changePassword, findAccount, normalizeEmail, signIn, signInDemo, signUp, readAuth, storeAuth, type Auth } from './auth'
import { AuthPage, Landing } from './Public'
import { PALETTE, readTheme, type Theme } from './theme'
import { ColorPicker, DatePicker, Dropdown, LanguageSelect, Logo, ThemeToggle } from './ui'
import { useWorkspace } from './data/useWorkspace'
import type { ActivityEvent, ChecklistItem, Project, Task, TaskPriority as Priority, TaskStatus as Status, User, WorkspaceRole, WorkspaceSnapshot } from './data/types'
import { addDays, monthGrid, todayISO } from './dates'
import { I18nContext, makeI18n, readLang, storeLang, useI18n, type I18n, type Lang } from './i18n'

type Page = 'dashboard' | 'projects' | 'tasks' | 'kanban' | 'calendar' | 'team' | 'reports' | 'account'
type NewProject = { name: string; description: string; due: string; color: string }

const STATUSES: Status[] = ['Backlog', 'In Progress', 'Review', 'Completed']
const PRIORITIES: Priority[] = ['Low', 'Medium', 'High']
const statusClass = (status: string) => status.toLowerCase().replace(' ', '-')
const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform)

const WorkspaceDataContext = createContext<WorkspaceSnapshot | null>(null)
function useWorkspaceData() {
  const value = useContext(WorkspaceDataContext)
  if (!value) throw new Error('Workspace data is unavailable')
  return value
}

const navigation: { id: Page; icon: typeof LayoutDashboard; section: 'overview' | 'work' | 'organization' }[] = [
  { id: 'dashboard', icon: LayoutDashboard, section: 'overview' },
  { id: 'projects', icon: FolderKanban, section: 'work' },
  { id: 'tasks', icon: ListChecks, section: 'work' },
  { id: 'kanban', icon: Layers3, section: 'work' },
  { id: 'calendar', icon: CalendarDays, section: 'work' },
  { id: 'team', icon: Users, section: 'organization' },
  { id: 'reports', icon: BarChart3, section: 'organization' },
]

// The route lives in the URL hash so refresh, bookmarks and the Back button work.
const currentHash = () => window.location.hash.slice(1)
const toPage = (hash: string): Page => hash === 'account' || navigation.some(item => item.id === hash) ? hash as Page : 'dashboard'

/** A new person gets initials as their code; on a clash the second letter is replaced by a digit. */
function makeUser(name: string, jobTitle: string, users: User[]): User {
  const words = name.trim().split(/\s+/)
  const initials = (words.length > 1 ? words[0][0] + words[words.length - 1][0] : words[0].slice(0, 2)).toUpperCase()
  const taken = new Set(users.map(user => user.code))
  const code = [initials, ...Array.from({ length: 9 }, (_, index) => `${initials[0]}${index + 2}`)].find(item => !taken.has(item)) ?? `U${users.length + 1}`
  return { id: `usr_${Date.now().toString(36)}`, code, name: name.trim(), jobTitle: jobTitle.trim(), color: PALETTE[users.length % PALETTE.length] }
}

function projectStats(project: Project, tasks: Task[]) {
  const list = tasks.filter(task => task.projectId === project.id)
  const done = list.filter(task => task.status === 'Completed').length
  return { total: list.length, done, progress: list.length ? Math.round((done / list.length) * 100) : 0 }
}

function activityText(item: ActivityEvent, { t, tc, date }: I18n) {
  if (!item.target) return item.summary
  const extra = item.kind === 'task_moved' ? t(`status.${item.extra}`) : item.kind === 'invite_sent' ? t(`role.${item.extra}`) : item.kind === 'event_created' && item.extra ? date(item.extra) : ''
  const key = item.kind === 'task_updated' ? `activity.task_updated.${item.extra ?? 'updated'}` : `activity.${item.kind}`
  return t(key, { target: tc(item.target), extra })
}

function downloadText(filename: string, contents: string, type: string) {
  const url = URL.createObjectURL(new Blob([contents], { type }))
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  // Revoking synchronously can cancel the download in some browsers.
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function Avatar({ code, small = false }: { code: string; small?: boolean }) {
  const { tc } = useI18n()
  const person = useWorkspaceData().users.find(user => user.code === code)
  return <span className={`avatar${small ? ' small' : ''}`} style={{ background: person?.color }} title={person ? tc(person.name) : code}>{code}</span>
}

function AvatarStack({ codes }: { codes: string[] }) {
  return <span className="avatar-stack">{codes.map(code => <Avatar key={code} code={code} small />)}</span>
}

const PRIORITY_ICON = { High: ChevronsUp, Medium: Equal, Low: ChevronDown }
function PriorityIcon({ priority }: { priority: Priority }) {
  const Icon = PRIORITY_ICON[priority]
  return <Icon size={14} strokeWidth={2.4} className={`prio-icon ${priority.toLowerCase()}`} aria-hidden="true" />
}

function PriorityBadge({ priority }: { priority: Priority }) {
  const { t } = useI18n()
  return <span className={`badge ${priority.toLowerCase()}`}><PriorityIcon priority={priority} />{t(`priority.${priority}`)}</span>
}

/** Jira-style key: project code plus task number, e.g. WP-3. */
function taskKey(task: Task, projects: Project[]) {
  return `${projects.find(project => project.id === task.projectId)?.icon ?? 'TASK'}-${task.id}`
}

function StatusLabel({ status }: { status: Status }) {
  const { t } = useI18n()
  return <span className="status"><i className={`status-dot ${statusClass(status)}`} />{t(`status.${status}`)}</span>
}

function DueDate({ due, done = false }: { due: string; done?: boolean }) {
  const { t, date } = useI18n()
  const today = todayISO()
  const tone = done ? '' : due < today ? ' overdue' : due === today ? ' today' : ''
  const label = due === today ? t('due.today') : due === addDays(today, 1) ? t('due.tomorrow') : date(due)
  return <time className={`due${tone}`} dateTime={due}>{label}</time>
}

function PageHeading({ title, subtitle, eyebrow, action }: { title: string; subtitle: string; eyebrow?: string; action?: ReactNode }) {
  return <div className="page-heading"><div>{eyebrow && <p className="eyebrow">{eyebrow}</p>}<h1>{title}</h1><p>{subtitle}</p></div>{action}</div>
}

function CardTitle({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return <div className="card-title"><div><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div>{action}</div>
}

function Modal({ label, onClose, wide = false, children }: { label: string; onClose: () => void; wide?: boolean; children: ReactNode }) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  return <div className="modal-backdrop" onMouseDown={onClose}><div className={`modal${wide ? ' wide' : ''}`} role="dialog" aria-modal="true" aria-label={label} onMouseDown={event => event.stopPropagation()}>{children}</div></div>
}

/** Closes a popover on outside click or Escape; clicks on its own trigger are ignored so the trigger can toggle it. */
function useDismiss(close: () => void) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const onDown = (event: MouseEvent) => {
      const target = event.target as Element
      if (ref.current && !ref.current.contains(target) && !target.closest('[data-popover-trigger]')) close()
    }
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') close() }
    document.addEventListener('mousedown', onDown)
    window.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('mousedown', onDown); window.removeEventListener('keydown', onKey) }
  }, [close])
  return ref
}

function GlobalSearchResults({ query, openTask, openProject, openPage, close }: { query: string; openTask: (task: Task) => void; openProject: (id: string) => void; openPage: (page: Page) => void; close: () => void }) {
  const { tasks, projects, users } = useWorkspaceData()
  const { t, tc } = useI18n()
  const q = query.trim().toLowerCase()
  const match = (...values: string[]) => values.some(value => value.toLowerCase().includes(q) || tc(value).toLowerCase().includes(q))
  const taskResults = q ? tasks.filter(task => match(task.title, task.project)).slice(0, 4) : []
  const projectResults = q ? projects.filter(project => match(project.name)).slice(0, 3) : []
  const userResults = q ? users.filter(user => match(user.name, user.jobTitle)).slice(0, 3) : []
  const pick = (action: () => void) => () => { action(); close() }
  const keep = (event: { preventDefault: () => void }) => event.preventDefault()
  return <div className="search-results">
    {!q && <div className="search-hint"><Search size={15} /><span>{t('search.hint')}</span><small>{t('search.esc')}</small></div>}
    {taskResults.map(task => <button key={`task-${task.id}`} onMouseDown={keep} onClick={pick(() => openTask(task))}><ListChecks size={16} /><span><strong>{tc(task.title)}</strong><small>{tc(task.project)} · {t(`status.${task.status}`)}</small></span><b>{t('search.task')}</b></button>)}
    {projectResults.map(project => <button key={project.id} onMouseDown={keep} onClick={pick(() => openProject(project.id))}><FolderKanban size={16} /><span><strong>{tc(project.name)}</strong><small>{tc(project.description ?? '')}</small></span><b>{t('search.project')}</b></button>)}
    {userResults.map(user => <button key={user.id} onMouseDown={keep} onClick={pick(() => openPage('team'))}><Users size={16} /><span><strong>{tc(user.name)}</strong><small>{tc(user.jobTitle)}</small></span><b>{t('search.person')}</b></button>)}
    {q && !taskResults.length && !projectResults.length && !userResults.length && <div className="search-hint"><Search size={15} /><span>{t('search.none', { query })}</span></div>}
  </div>
}

function Dashboard({ openTask, newTask, goTo, canEdit }: { openTask: (task: Task) => void; newTask: () => void; goTo: (page: Page) => void; canEdit: boolean }) {
  const { projects, tasks, activity, users, session } = useWorkspaceData()
  const i18n = useI18n()
  const { t, tc, date, when } = i18n
  const today = todayISO()
  const me = users.find(user => user.id === session.userId)
  const hour = new Date().getHours()
  const done = tasks.filter(task => task.status === 'Completed').length
  const open = tasks.filter(task => task.status !== 'Completed')
  const overdue = open.filter(task => task.due < today).length
  const dueSoon = open.filter(task => task.due >= today && task.due <= addDays(today, 7)).length
  const rate = tasks.length ? Math.round((done / tasks.length) * 100) : 0
  const byStatus = STATUSES.map(status => ({ status, count: tasks.filter(task => task.status === status).length }))
  const share = (count: number) => (tasks.length ? (count / tasks.length) * 100 : 0)
  const gradient = byStatus.map(({ status, count }, index) => {
    const from = byStatus.slice(0, index).reduce((sum, item) => sum + share(item.count), 0)
    return `var(--${statusClass(status)}) ${from}% ${from + share(count)}%`
  }).join(', ')
  const upcoming = [...open].sort((a, b) => a.due.localeCompare(b.due)).slice(0, 5)
  const stats = [
    { label: t('stat.projects'), value: projects.length, note: t('stat.projectsNote', { n: open.length }), icon: FolderKanban, tone: '' },
    { label: t('stat.completed'), value: done, note: t('stat.completedNote', { n: rate }), icon: CheckCircle2, tone: '' },
    { label: t('stat.dueSoon'), value: dueSoon, note: t('stat.dueSoonNote'), icon: Clock3, tone: '' },
    { label: t('stat.overdue'), value: overdue, note: overdue ? t('stat.overdueNote') : t('stat.overdueNone'), icon: AlertTriangle, tone: overdue ? 'danger' : '' },
  ]
  const greeting = hour < 12 ? 'greeting.morning' : hour < 18 ? 'greeting.afternoon' : 'greeting.evening'
  return <>
    <PageHeading eyebrow={date(today, 'long')} title={t(greeting, { name: tc(me?.name ?? '').split(' ')[0] })} subtitle={t('dashboard.subtitle')} action={canEdit && <button className="btn primary" onClick={newTask}><Plus size={16} />{t('action.addTask')}</button>} />
    <section className="stats">{stats.map(({ label, value, note, icon: Icon, tone }) => <article className={`card stat ${tone}`} key={label}><div className="stat-head"><span>{label}</span><Icon size={16} /></div><strong>{value}</strong><small>{note}</small></article>)}</section>
    <div className="grid wide-left">
      <section className="card">
        <CardTitle title={t('dashboard.projects')} subtitle={t('dashboard.projectsSub')} action={<button className="btn ghost sm" onClick={() => goTo('projects')}>{t('action.viewAll')}<ArrowUpRight size={14} /></button>} />
        <div className="project-list">{projects.map(project => {
          const stats = projectStats(project, tasks)
          return <div className="project-row" key={project.id}><span className="project-icon" style={{ '--c': project.color } as CSSProperties}>{project.icon}</span><div className="grow"><div className="row-between"><strong>{tc(project.name)}</strong><span className="muted">{stats.done}/{stats.total}</span></div><div className="progress"><i style={{ width: `${stats.progress}%`, background: project.color }} /></div></div><b className="pct">{stats.progress}%</b></div>
        })}</div>
      </section>
      <section className="card">
        <CardTitle title={t('dashboard.status')} subtitle={t('dashboard.statusSub', { n: tasks.length })} />
        <div className="donut-wrap"><div className="donut" style={{ background: `conic-gradient(${gradient || 'var(--muted) 0 100%'})` }}><div><strong>{rate}%</strong><span>{t('dashboard.done')}</span></div></div>
          <ul className="legend">{byStatus.map(({ status, count }) => <li key={status}><i className={`status-dot ${statusClass(status)}`} />{t(`status.${status}`)}<b>{count}</b></li>)}</ul></div>
      </section>
    </div>
    <div className="grid">
      <section className="card">
        <CardTitle title={t('dashboard.upcoming')} subtitle={t('dashboard.upcomingSub')} action={<button className="btn ghost sm" onClick={() => goTo('tasks')}>{t('action.viewTasks')}<ArrowUpRight size={14} /></button>} />
        <div className="list">{upcoming.map(task => <button className="list-row" key={task.id} onClick={() => openTask(task)}><i className={`status-dot ${statusClass(task.status)}`} /><span className="grow"><strong>{tc(task.title)}</strong><small>{tc(task.project)}</small></span><DueDate due={task.due} /></button>)}{!upcoming.length && <p className="empty">{t('dashboard.noUpcoming')}</p>}</div>
      </section>
      <section className="card">
        <CardTitle title={t('dashboard.activity')} subtitle={t('dashboard.activitySub')} />
        <div className="feed">{activity.slice(0, 6).map(item => {
          const actor = users.find(user => user.id === item.actorId)
          return <article key={item.id}><Avatar code={actor?.code ?? '??'} small /><p><strong>{tc(actor?.name ?? '')}</strong> {activityText(item, i18n)}</p><time>{when(item.createdAt)}</time></article>
        })}</div>
      </section>
    </div>
  </>
}

function Projects({ newProject, openProject, canEdit }: { newProject: () => void; openProject: (id: string) => void; canEdit: boolean }) {
  const { projects, tasks } = useWorkspaceData()
  const { t, tc, tn } = useI18n()
  const [filter, setFilter] = useState<'all' | 'active' | 'completed'>('all')
  const rows = projects.map(project => ({ project, ...projectStats(project, tasks) }))
  const isDone = (row: { total: number; done: number }) => row.total > 0 && row.done === row.total
  const counts = { all: rows.length, active: rows.filter(row => !isDone(row)).length, completed: rows.filter(isDone).length }
  const shown = rows.filter(row => filter === 'all' || (filter === 'completed') === isDone(row))
  return <>
    <PageHeading title={t('nav.projects')} subtitle={t('projects.subtitle')} action={canEdit && <button className="btn primary" onClick={newProject}><Plus size={16} />{t('action.newProject')}</button>} />
    <div className="tabs" role="tablist">{(['all', 'active', 'completed'] as const).map(key => <button role="tab" aria-selected={filter === key} className={filter === key ? 'active' : ''} onClick={() => setFilter(key)} key={key}>{t(`projects.${key}`)}<span>{counts[key]}</span></button>)}</div>
    <section className="project-grid">
      {shown.map(({ project, total, progress }) => <article className="card project-card" key={project.id}>
        <div className="row-between"><span className="project-icon lg" style={{ '--c': project.color } as CSSProperties}>{project.icon}</span><AvatarStack codes={project.memberCodes} /></div>
        <h3><button className="stretched" onClick={() => openProject(project.id)}>{tc(project.name)}</button></h3>
        <p>{tc(project.description ?? '')}</p>
        <div className="meta"><span><ListChecks size={14} />{tn('count.tasks', total)}</span><span><CalendarDays size={14} />{t('projects.due')}: <DueDate due={project.due} done={progress === 100} /></span></div>
        <div className="row-between small"><span>{t('projects.progress')}</span><b>{progress}%</b></div>
        <div className="progress"><i style={{ width: `${progress}%`, background: project.color }} /></div>
      </article>)}
      {!shown.length && <p className="empty">{t('projects.empty')}</p>}
    </section>
  </>
}

function Tasks({ openTask, newTask, canEdit, projectFilter, setProjectFilter }: { openTask: (task: Task) => void; newTask: () => void; canEdit: boolean; projectFilter: string; setProjectFilter: (id: string) => void }) {
  const { tasks, projects, users, session } = useWorkspaceData()
  const { t, tc, locale } = useI18n()
  const myCode = users.find(user => user.id === session.userId)?.code
  const [query, setQuery] = useState('')
  const [mine, setMine] = useState(false)
  const [status, setStatus] = useState<'All' | Status>('All')
  const [priority, setPriority] = useState<'All' | Priority>('All')
  const [sort, setSort] = useState<'updated' | 'title' | 'due' | 'priority'>('updated')
  const q = query.trim().toLowerCase()
  const filtered = tasks
    .filter(task => !q || [task.title, task.project, tc(task.title), tc(task.project)].some(value => value.toLowerCase().includes(q)))
    .filter(task => !mine || (myCode !== undefined && task.assignees.includes(myCode)))
    .filter(task => status === 'All' || task.status === status)
    .filter(task => priority === 'All' || task.priority === priority)
    .filter(task => projectFilter === 'All' || task.projectId === projectFilter)
    .sort((a, b) => sort === 'title' ? tc(a.title).localeCompare(tc(b.title), locale)
      : sort === 'due' ? a.due.localeCompare(b.due)
        : sort === 'priority' ? PRIORITIES.indexOf(b.priority) - PRIORITIES.indexOf(a.priority)
          : b.updatedAt.localeCompare(a.updatedAt))
  return <>
    <PageHeading title={t('nav.tasks')} subtitle={t('tasks.subtitle')} action={canEdit && <button className="btn primary" onClick={newTask}><Plus size={16} />{t('action.addTask')}</button>} />
    <div className="toolbar">
      <label className="search-box"><Search size={16} /><input value={query} onChange={event => setQuery(event.target.value)} placeholder={t('tasks.search')} aria-label={t('tasks.search')} /></label>
      <div className="filters">
        <button type="button" className={`chip-toggle${mine ? ' on' : ''}`} aria-pressed={mine} onClick={() => setMine(value => !value)}><UserRound size={14} />{t('filter.mine')}</button>
        <Dropdown prefix={t('filter.status')} label={t('filter.byStatus')} value={status} onChange={setStatus} options={[{ value: 'All' as const, label: t('filter.all') }, ...STATUSES.map(value => ({ value, label: t(`status.${value}`), icon: <i className={`status-dot ${statusClass(value)}`} /> }))]} />
        <Dropdown prefix={t('filter.priority')} label={t('filter.byPriority')} value={priority} onChange={setPriority} options={[{ value: 'All' as const, label: t('filter.all') }, ...PRIORITIES.map(value => ({ value, label: t(`priority.${value}`) }))]} />
        <Dropdown prefix={t('filter.project')} label={t('filter.byProject')} value={projectFilter} onChange={setProjectFilter} options={[{ value: 'All', label: t('filter.all') }, ...projects.map(project => ({ value: project.id, label: tc(project.name), icon: <i className="color-dot" style={{ background: project.color }} /> }))]} />
        <Dropdown prefix={t('filter.sort')} label={t('filter.sortLabel')} value={sort} onChange={setSort} options={(['updated', 'due', 'priority', 'title'] as const).map(value => ({ value, label: t(`sort.${value}`) }))} />
      </div>
    </div>
    <section className="card table-card">
      <div className="task-table head"><span>{t('table.task')}</span><span>{t('table.project')}</span><span>{t('table.status')}</span><span>{t('table.priority')}</span><span>{t('table.due')}</span><span>{t('table.assignees')}</span></div>
      {filtered.map(task => <button className="task-table row" key={task.id} onClick={() => openTask(task)}>
        <span className="task-title"><i className={task.status === 'Completed' ? 'check done' : 'check'}>{task.status === 'Completed' && <Check size={11} />}</i><b>{tc(task.title)}</b><ChecklistCount task={task} /></span>
        <span className="muted">{tc(task.project)}</span><StatusLabel status={task.status} /><span><PriorityBadge priority={task.priority} /></span><DueDate due={task.due} done={task.status === 'Completed'} /><AvatarStack codes={task.assignees} />
      </button>)}
      {!filtered.length && <p className="empty">{t('tasks.empty')}</p>}
    </section>
  </>
}

function Kanban({ moveTask, openTask, newTask, canEdit }: { moveTask: (id: number, status: Status) => void; openTask: (task: Task) => void; newTask: (status?: Status) => void; canEdit: boolean }) {
  const { tasks, projects } = useWorkspaceData()
  const { t, tc } = useI18n()
  const [dragging, setDragging] = useState<number | null>(null)
  const [over, setOver] = useState<Status | null>(null)
  const drop = (event: DragEvent, status: Status) => {
    event.preventDefault()
    const task = tasks.find(item => item.id === dragging)
    if (task && task.status !== status) moveTask(task.id, status)
    setDragging(null)
    setOver(null)
  }
  return <>
    <PageHeading title={t('kanban.title')} subtitle={t('kanban.subtitle')} action={canEdit && <button className="btn primary" onClick={() => newTask()}><Plus size={16} />{t('action.addTask')}</button>} />
    <section className="board">{STATUSES.map(status => {
      const items = tasks.filter(task => task.status === status).sort((a, b) => a.order - b.order)
      return <div className={`kanban-column${over === status ? ' over' : ''}`} key={status} onDragOver={event => { event.preventDefault(); if (over !== status) setOver(status) }} onDrop={event => drop(event, status)}>
        <div className="column-title"><span><i className={`status-dot ${statusClass(status)}`} /><strong>{t(`status.${status}`)}</strong><em>{items.length}</em></span>{canEdit && <button className="icon-btn" aria-label={t('kanban.addTo', { status: t(`status.${status}`) })} onClick={() => newTask(status)}><Plus size={16} /></button>}</div>
        <div className="kanban-tasks">
          {items.map(task => <article className="kanban-card" key={task.id} role="button" tabIndex={0} draggable={canEdit}
            onDragStart={event => { event.dataTransfer.effectAllowed = 'move'; setDragging(task.id) }} onDragEnd={() => { setDragging(null); setOver(null) }}
            onClick={() => openTask(task)} onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); openTask(task) } }}>
            <div className="row-between"><span className="muted small">{tc(task.project)}</span><PriorityBadge priority={task.priority} /></div>
            <h3>{tc(task.title)}</h3>
            <span className="card-key">{taskKey(task, projects)}</span>
            <div className="row-between"><AvatarStack codes={task.assignees} /><span className="card-counts"><ChecklistCount task={task} /><span><MessageSquare size={13} />{task.comments}</span><span><Paperclip size={13} />{task.files}</span><DueDate due={task.due} done={task.status === 'Completed'} /></span></div>
          </article>)}
          {!items.length && <p className="column-empty">{t('kanban.empty')}</p>}
        </div>
      </div>
    })}</section>
  </>
}

function CalendarPage({ openTask, newEvent, canEdit }: { openTask: (task: Task) => void; newEvent: (date: string) => void; canEdit: boolean }) {
  const { tasks, projects, calendarEvents } = useWorkspaceData()
  const { t, tc, date, monthTitle, weekdays } = useI18n()
  const today = todayISO()
  const [month, setMonth] = useState(today.slice(0, 7))
  const projectColor = (task: Task) => projects.find(project => project.id === task.projectId)?.color
  // Phones get a readable list under the grid, where day cells are too small for titles.
  const agenda = [
    ...calendarEvents.filter(event => event.date.startsWith(month)).map(event => ({ key: event.id, day: event.date, title: tc(event.title), color: event.color, task: undefined as Task | undefined })),
    ...tasks.filter(task => task.due.startsWith(month)).map(task => ({ key: `task-${task.id}`, day: task.due, title: tc(task.title), color: projectColor(task), task })),
  ].sort((a, b) => a.day.localeCompare(b.day))
  const [year, monthNumber] = month.split('-').map(Number)
  const shift = (delta: number) => {
    const next = new Date(year, monthNumber - 1 + delta, 1)
    setMonth(`${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, '0')}`)
  }
  const title = monthTitle(year, monthNumber)
  return <>
    <PageHeading title={t('nav.calendar')} subtitle={t('calendar.subtitle')} action={canEdit && <button className="btn primary" onClick={() => newEvent(today)}><Plus size={16} />{t('action.addEvent')}</button>} />
    <section className="card calendar">
      <div className="calendar-top"><div className="row"><button className="icon-btn" aria-label={t('calendar.prev')} onClick={() => shift(-1)}><ChevronLeft size={18} /></button><button className="icon-btn" aria-label={t('calendar.next')} onClick={() => shift(1)}><ChevronRight size={18} /></button><h2>{title}</h2></div><button className="btn outline sm" onClick={() => setMonth(today.slice(0, 7))}>{t('calendar.today')}</button></div>
      <div className="calendar-grid head">{weekdays().map(day => <span key={day}>{day}</span>)}</div>
      <div className="calendar-grid days">{monthGrid(month).map(day => <div key={day} className={`calendar-day${day.slice(0, 7) !== month ? ' muted' : ''}${day === today ? ' current' : ''}`}>
        <b>{Number(day.slice(8))}</b>
        {calendarEvents.filter(event => event.date === day).map(event => <span className="chip event" key={event.id} style={{ borderLeftColor: event.color, '--c': event.color } as CSSProperties}>{tc(event.title)}</span>)}
        {tasks.filter(task => task.due === day).map(task => <button className={`chip${task.status === 'Completed' ? ' done' : ''}`} key={task.id} style={{ borderLeftColor: projectColor(task), '--c': projectColor(task) } as CSSProperties} onClick={() => openTask(task)}>{tc(task.title)}</button>)}
      </div>)}</div>
    </section>
    <section className="card agenda" aria-label={t('calendar.agenda')}>
      <CardTitle title={t('calendar.agenda')} subtitle={title} />
      {agenda.length ? <ul>{agenda.map(item => <li key={item.key}>
        {item.task
          ? <button className="list-row" onClick={() => openTask(item.task!)}><i className="color-dot" style={{ background: item.color }} /><span className="grow"><strong className={item.task.status === 'Completed' ? 'done' : ''}>{item.title}</strong><small>{t(`status.${item.task.status}`)}</small></span><time dateTime={item.day}>{date(item.day)}</time></button>
          : <div className="list-row"><i className="color-dot round" style={{ background: item.color }} /><span className="grow"><strong>{item.title}</strong><small>{t('calendar.event')}</small></span><time dateTime={item.day}>{date(item.day)}</time></div>}
      </li>)}</ul> : <p className="empty">{t('calendar.agendaEmpty')}</p>}
    </section>
  </>
}

function TeamPage({ invite, canInvite }: { invite: () => void; canInvite: boolean }) {
  const { users, invitations, tasks, projects, memberships } = useWorkspaceData()
  const { t, tc, tn, when } = useI18n()
  const openTasks = tasks.filter(task => task.status !== 'Completed')
  const rows = users.map(person => ({
    person,
    role: memberships.find(membership => membership.userId === person.id)?.role ?? 'member',
    open: openTasks.filter(task => task.assignees.includes(person.code)).length,
    done: tasks.filter(task => task.status === 'Completed' && task.assignees.includes(person.code)).length,
    projectCount: projects.filter(project => project.memberCodes.includes(person.code)).length,
  }))
  const busiest = Math.max(1, ...rows.map(row => row.open))
  return <>
    <PageHeading title={t('nav.team')} subtitle={t('team.subtitle')} action={canInvite && <button className="btn primary" onClick={invite}><UserPlus size={16} />{t('action.invite')}</button>} />
    <section className="stats three">
      <article className="card stat"><div className="stat-head"><span>{t('team.members')}</span><Users size={16} /></div><strong>{users.length}</strong></article>
      <article className="card stat"><div className="stat-head"><span>{t('team.openTasks')}</span><ListChecks size={16} /></div><strong>{openTasks.length}</strong></article>
      <article className="card stat"><div className="stat-head"><span>{t('team.pendingInvites')}</span><UserPlus size={16} /></div><strong>{invitations.length}</strong></article>
    </section>
    {invitations.length > 0 && <section className="card invites"><CardTitle title={t('team.pending')} /><ul>{invitations.map(invitation => <li key={invitation.id}><span>{invitation.email}</span><span className="badge">{t(`role.${invitation.role}`)}</span><time>{when(invitation.createdAt)}</time></li>)}</ul></section>}
    <section className="team-grid">{rows.map(({ person, role, open, done, projectCount }) => <article className="card member" key={person.id}>
      <div className="row"><Avatar code={person.code} /><div className="grow"><h3>{tc(person.name)}</h3><p>{tc(person.jobTitle)}</p></div><span className="badge">{t(`role.${role}`)}</span></div>
      <div className="row-between small"><span>{t('team.workload')}</span><b>{tn('count.openTasks', open)}</b></div>
      <div className="progress"><i style={{ width: `${(open / busiest) * 100}%`, background: person.color }} /></div>
      <div className="member-stats"><span><b>{done}</b> {t('team.completed')}</span><span><b>{projectCount}</b> {t('team.projects')}</span></div>
    </article>)}</section>
  </>
}

function Reports({ canExport }: { canExport: boolean }) {
  const { projects, tasks, users } = useWorkspaceData()
  const { t, tc } = useI18n()
  const today = todayISO()
  const done = tasks.filter(task => task.status === 'Completed').length
  const open = tasks.filter(task => task.status !== 'Completed')
  const overdue = open.filter(task => task.due < today).length
  const highOpen = open.filter(task => task.priority === 'High').length
  const perUser = users.map(user => ({ user, count: open.filter(task => task.assignees.includes(user.code)).length }))
  const maxLoad = Math.max(1, ...perUser.map(item => item.count))
  const exportReport = () => {
    const escape = (value: string | number) => `"${String(value).replaceAll('"', '""')}"`
    const rows = [[t('table.task'), t('table.project'), t('table.status'), t('table.priority'), t('table.due'), t('table.assignees')], ...tasks.map(task => [tc(task.title), tc(task.project), t(`status.${task.status}`), t(`priority.${task.priority}`), task.due, task.assignees.join(' ')])]
    // BOM so Excel opens Azerbaijani and Cyrillic text correctly.
    downloadText('planora-task-report.csv', '﻿' + rows.map(row => row.map(escape).join(',')).join('\r\n'), 'text/csv;charset=utf-8')
  }
  const stats = [
    [t('reports.rate'), `${tasks.length ? Math.round((done / tasks.length) * 100) : 0}%`, t('reports.rateNote', { done, total: tasks.length })],
    [t('reports.open'), open.length, t('reports.openNote')],
    [t('reports.overdue'), overdue, t('reports.overdueNote')],
    [t('reports.high'), highOpen, t('reports.highNote')],
  ]
  return <>
    <PageHeading title={t('nav.reports')} subtitle={t('reports.subtitle')} action={canExport && <button className="btn primary" onClick={exportReport}><Download size={16} />{t('action.exportCsv')}</button>} />
    <section className="stats">{stats.map(([label, value, note]) => <article className="card stat" key={String(label)}><div className="stat-head"><span>{label}</span></div><strong>{value}</strong><small>{note}</small></article>)}</section>
    <div className="grid">
      <section className="card">
        <CardTitle title={t('reports.byProject')} subtitle={t('reports.byProjectSub')} />
        <div className="stacked-list">{projects.map(project => {
          const list = tasks.filter(task => task.projectId === project.id)
          return <div key={project.id}><div className="row-between small"><span>{tc(project.name)}</span><b>{list.length}</b></div><div className="stacked">{STATUSES.map(status => {
            const count = list.filter(task => task.status === status).length
            return count ? <i key={status} className={statusClass(status)} style={{ flexGrow: count }} title={`${t(`status.${status}`)}: ${count}`} /> : null
          })}</div></div>
        })}</div>
        <ul className="legend inline">{STATUSES.map(status => <li key={status}><i className={`status-dot ${statusClass(status)}`} />{t(`status.${status}`)}</li>)}</ul>
      </section>
      <section className="card">
        <CardTitle title={t('reports.workload')} subtitle={t('reports.workloadSub')} />
        <div className="bars">{perUser.map(({ user, count }) => <div className="bar-col" key={user.id} title={tc(user.name)}><b>{count}</b><div className="bar-track"><i style={{ height: `${(count / maxLoad) * 100}%`, background: user.color }} /></div><span>{user.code}</span></div>)}</div>
      </section>
    </div>
  </>
}

function TaskModal({ task, isNew, close, save, remove, addComment, readOnly }: { task: Task; isNew: boolean; close: () => void; save: (task: Task) => void; remove: (taskId: number) => void; addComment: (taskId: number, body: string, attachmentName?: string) => void; readOnly: boolean }) {
  const { projects, comments, users, session } = useWorkspaceData()
  const currentCode = users.find(user => user.id === session.userId)?.code ?? '??'
  const { t, tc, when } = useI18n()
  // Demo content is shown translated; untouched fields keep their original stored text.
  const [draft, setDraft] = useState({ ...task, title: tc(task.title), description: tc(task.description) })
  const [comment, setComment] = useState('')
  const [attachment, setAttachment] = useState('')
  const [error, setError] = useState('')
  const taskComments = comments.filter(item => item.taskId === task.id)
  const set = (patch: Partial<Task>) => setDraft(current => ({ ...current, ...patch }))
  const toggleAssignee = (code: string) => set({ assignees: draft.assignees.includes(code) ? draft.assignees.filter(item => item !== code) : [...draft.assignees, code] })
  const submit = (event: FormEvent) => {
    event.preventDefault()
    const title = draft.title.trim()
    if (!title) { setError(t('form.titleRequired')); return }
    save({ ...draft, title: title === tc(task.title) ? task.title : title, description: draft.description === tc(task.description) ? task.description : draft.description })
    close()
  }
  const postComment = () => {
    if (!comment.trim()) return
    addComment(task.id, comment.trim(), attachment.trim() || undefined)
    setComment('')
    setAttachment('')
  }
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const deleteTask = () => { remove(task.id); close() }
  const heading = isNew ? t('task.create') : t('task.details')
  const project = projects.find(item => item.id === draft.projectId)
  return <Modal label={heading} onClose={close} wide><form className="task-form issue" onSubmit={submit} noValidate>
    <header className="issue-top">
      <nav className="issue-crumbs" aria-label={t('task.project')}>
        <span className="project-icon xs" style={{ '--c': project?.color } as CSSProperties}>{project?.icon}</span>
        <span>{tc(project?.name ?? draft.project)}</span><ChevronRight size={14} aria-hidden="true" />
        <span className="issue-key">{taskKey(draft, projects)}</span>
      </nav>
      <h2 className="sr-only">{heading}</h2>
      <div className="issue-actions">
        {!isNew && !readOnly && <button type="button" className="icon-btn" aria-label={t('task.delete')} title={t('task.delete')} onClick={() => setConfirmingDelete(true)}><Trash2 size={16} /></button>}
        <button type="button" className="icon-btn" aria-label={t('action.close')} onClick={close}><X size={18} /></button>
      </div>
    </header>
    <div className="issue-body">
      <div className="issue-main">
        {readOnly && <div className="note">{t('task.readOnly')}</div>}
        <fieldset disabled={readOnly}>
          <textarea className="issue-title" rows={1} value={draft.title} placeholder={t('task.namePlaceholder')} aria-label={t('task.name')} aria-invalid={Boolean(error)} autoFocus={!readOnly && isNew}
            onChange={event => { set({ title: event.target.value.replace(/\n/g, ' ') }); setError('') }} onKeyDown={event => { if (event.key === 'Enter') event.preventDefault() }} />
          {error && <p className="field-error" role="alert">{error}</p>}
          <section className="issue-section"><h3>{t('task.description')}</h3>
            <textarea className="issue-desc" rows={4} value={draft.description} placeholder={t('task.descriptionPlaceholder')} aria-label={t('task.description')} onChange={event => set({ description: event.target.value })} />
          </section>
        </fieldset>
        <Checklist items={draft.checklist ?? []} onChange={checklist => set({ checklist })} readOnly={readOnly} />
        {!isNew && <section className="comments">
          <div className="comments-title"><strong>{t('task.discussion')}</strong><span>{taskComments.length}</span></div>
          {!readOnly && <div className="composer-row"><Avatar code={currentCode} small /><div className="composer"><textarea rows={2} value={comment} onChange={event => setComment(event.target.value)} placeholder={t('task.commentPlaceholder')} aria-label={t('task.commentPlaceholder')} /><div><label><Paperclip size={14} /><input value={attachment} onChange={event => setAttachment(event.target.value)} placeholder={t('task.attachment')} aria-label={t('task.attachment')} /></label><button type="button" className="btn primary sm" onClick={postComment} disabled={!comment.trim()}><Send size={14} />{t('task.post')}</button></div></div></div>}
          {taskComments.map(item => {
            const author = users.find(user => user.id === item.authorId)
            return <article className="comment" key={item.id}><Avatar code={author?.code ?? '??'} small /><div><p><strong>{tc(author?.name ?? '')}</strong><time>{when(item.createdAt)}</time></p><span>{tc(item.body)}</span>{item.attachmentName && <small><Paperclip size={12} />{item.attachmentName}</small>}</div></article>
          })}
          {!taskComments.length && <p className="muted small">{t('task.noComments')}</p>}
        </section>}
      </div>
      <aside className="issue-side">
        <Dropdown label={t('task.status')} disabled={readOnly} className={`status-pick ${statusClass(draft.status)}`} value={draft.status} onChange={value => set({ status: value })} options={STATUSES.map(value => ({ value, label: t(`status.${value}`), icon: <i className={`status-dot ${statusClass(value)}`} /> }))} />
        <section className="issue-details">
          <h3>{t('task.detailsPanel')}</h3>
          <dl>
            <dt className="wide">{t('task.assignees')}</dt>
            <dd className="wide"><div className="assignees">{users.map(user => <button type="button" key={user.id} disabled={readOnly} className={`assignee${draft.assignees.includes(user.code) ? ' on' : ''}`} aria-pressed={draft.assignees.includes(user.code)} onClick={() => toggleAssignee(user.code)}><Avatar code={user.code} small />{tc(user.name).split(' ')[0]}</button>)}</div></dd>
            <dt>{t('task.priority')}</dt>
            <dd><Dropdown label={t('task.priority')} disabled={readOnly} className="ghost" value={draft.priority} onChange={value => set({ priority: value })} options={PRIORITIES.map(value => ({ value, label: t(`priority.${value}`), icon: <PriorityIcon priority={value} /> }))} /></dd>
            <dt>{t('task.project')}</dt>
            <dd><Dropdown label={t('task.project')} disabled={readOnly} className="ghost" value={draft.projectId} onChange={id => { const next = projects.find(item => item.id === id); if (next) set({ projectId: next.id, project: next.name }) }} options={projects.map(item => ({ value: item.id, label: tc(item.name), icon: <i className="color-dot" style={{ background: item.color }} /> }))} /></dd>
            <dt>{t('task.due')}</dt>
            <dd>{readOnly ? <span className="dropdown ghost date-field" aria-disabled="true"><CalendarDays size={15} /><DueDate due={draft.due} /></span> : <DatePicker label={t('task.due')} value={draft.due} onChange={due => set({ due })} />}</dd>
          </dl>
        </section>
        {!isNew && <p className="issue-meta"><Clock3 size={13} aria-hidden="true" />{t('task.updated', { when: when(task.updatedAt) })}</p>}
      </aside>
    </div>
    {confirmingDelete
      ? <div className="modal-footer confirm" role="alertdialog" aria-label={t('task.delete')}><p>{t('task.deleteConfirm', { task: tc(task.title) })}</p><button type="button" className="btn outline" onClick={() => setConfirmingDelete(false)} autoFocus>{t('action.cancel')}</button><button type="button" className="btn danger-solid" onClick={deleteTask}><Trash2 size={15} />{t('task.deleteYes')}</button></div>
      : <div className="modal-footer"><button type="button" className="btn outline" onClick={close}>{readOnly ? t('action.close') : t('action.cancel')}</button>{!readOnly && <button type="submit" className="btn primary">{t('task.save')}</button>}</div>}
  </form></Modal>
}

function Checklist({ items, onChange, readOnly }: { items: ChecklistItem[]; onChange: (items: ChecklistItem[]) => void; readOnly: boolean }) {
  const { t, tc } = useI18n()
  const [text, setText] = useState('')
  const done = items.filter(item => item.done).length
  const add = () => {
    if (!text.trim()) return
    onChange([...items, { id: `chk_${Date.now().toString(36)}`, text: text.trim(), done: false }])
    setText('')
  }
  return <section className="checklist" aria-label={t('checklist.title')}>
    <div className="checklist-head"><strong>{t('checklist.title')}</strong>{items.length > 0 && <span>{t('checklist.progress', { done, total: items.length })}</span>}</div>
    {items.length > 0 && <div className="progress thin"><i style={{ width: `${(done / items.length) * 100}%` }} /></div>}
    <ul>{items.map(item => <li key={item.id} className={item.done ? 'done' : ''}>
      <button type="button" role="checkbox" aria-checked={item.done} disabled={readOnly} onClick={() => onChange(items.map(other => other.id === item.id ? { ...other, done: !other.done } : other))}>
        <i className={item.done ? 'check done' : 'check'}>{item.done && <Check size={11} />}</i><span>{tc(item.text)}</span>
      </button>
      {!readOnly && <button type="button" className="icon-btn sm" aria-label={t('checklist.remove', { item: tc(item.text) })} onClick={() => onChange(items.filter(other => other.id !== item.id))}><X size={14} /></button>}
    </li>)}</ul>
    {!items.length && readOnly && <p className="muted small">{t('checklist.empty')}</p>}
    {!readOnly && <div className="checklist-add"><Plus size={15} aria-hidden="true" /><input value={text} onChange={event => setText(event.target.value)} placeholder={items.length ? t('checklist.add') : t('checklist.empty')} aria-label={t('checklist.add')}
      onKeyDown={event => { if (event.key === 'Enter') { event.preventDefault(); add() } }} />{text.trim() && <button type="button" className="btn outline sm" onClick={add}>{t('checklist.addAction')}</button>}</div>}
  </section>
}

function ChecklistCount({ task }: { task: Task }) {
  const { t } = useI18n()
  const items = task.checklist ?? []
  if (!items.length) return null
  const done = items.filter(item => item.done).length
  return <span className={`checklist-count${done === items.length ? ' complete' : ''}`} title={t('checklist.progress', { done, total: items.length })}><ListChecks size={13} />{done}/{items.length}</span>
}

function DialogShell({ icon, title, text, close, onSubmit, submitLabel, children }: { icon: ReactNode; title: string; text: string; close: () => void; onSubmit: (event: FormEvent) => void; submitLabel: string; children: ReactNode }) {
  const { t } = useI18n()
  return <Modal label={title} onClose={close}><form className="dialog" onSubmit={onSubmit}>
    <div className="dialog-head"><span className="dialog-icon">{icon}</span><button type="button" className="icon-btn" aria-label={t('action.close')} onClick={close}><X size={18} /></button></div>
    <h2>{title}</h2><p>{text}</p>
    {children}
    <div className="dialog-actions"><button type="button" className="btn outline" onClick={close}>{t('action.cancel')}</button><button type="submit" className="btn primary">{submitLabel}</button></div>
  </form></Modal>
}

function InviteModal({ close, invite }: { close: () => void; invite: (email: string, role: WorkspaceRole, projectId?: string) => void }) {
  const { projects } = useWorkspaceData()
  const { t, tc } = useI18n()
  const [email, setEmail] = useState('')
  const [role, setRole] = useState<WorkspaceRole>('member')
  const [projectId, setProjectId] = useState('')
  const submit = (event: FormEvent) => { event.preventDefault(); if (!email.trim()) return; invite(email.trim(), role, projectId || undefined); close() }
  return <DialogShell icon={<UserPlus size={18} />} title={t('invite.title')} text={t('invite.text')} close={close} onSubmit={submit} submitLabel={t('invite.send')}>
    <label className="field"><span>{t('invite.email')}</span><input type="email" required value={email} onChange={event => setEmail(event.target.value)} placeholder="name@company.az" autoFocus /></label>
    <div className="field-grid">
      <div className="field"><span>{t('invite.role')}</span><Dropdown label={t('invite.role')} value={role} onChange={setRole} options={(['member', 'viewer', 'admin'] as const).map(value => ({ value, label: t(`role.${value}`) }))} /></div>
      <div className="field"><span>{t('invite.project')}</span><Dropdown label={t('invite.project')} value={projectId} onChange={setProjectId} options={[{ value: '', label: t('invite.noProject') }, ...projects.map(project => ({ value: project.id, label: tc(project.name), icon: <i className="color-dot" style={{ background: project.color }} /> }))]} /></div>
    </div>
  </DialogShell>
}

function EventModal({ initialDate, close, create }: { initialDate: string; close: () => void; create: (title: string, date: string, color: string) => void }) {
  const { t } = useI18n()
  const [title, setTitle] = useState('')
  const [date, setDate] = useState(initialDate)
  const [color, setColor] = useState(PALETTE[1])
  const submit = (event: FormEvent) => { event.preventDefault(); if (!title.trim() || !date) return; create(title.trim(), date, color); close() }
  return <DialogShell icon={<CalendarDays size={18} />} title={t('event.title')} text={t('event.text')} close={close} onSubmit={submit} submitLabel={t('event.create')}>
    <label className="field"><span>{t('event.name')}</span><input required value={title} onChange={event => setTitle(event.target.value)} placeholder={t('event.namePlaceholder')} autoFocus /></label>
    <div className="field"><span>{t('event.date')}</span><DatePicker label={t('event.date')} value={date} onChange={setDate} /></div>
    <ColorPicker label={t('event.color')} name="event-color" value={color} onChange={setColor} />
  </DialogShell>
}

function ProjectModal({ close, create }: { close: () => void; create: (project: NewProject) => void }) {
  const { t } = useI18n()
  const [form, setForm] = useState<NewProject>({ name: '', description: '', due: addDays(todayISO(), 30), color: PALETTE[4] })
  const set = (patch: Partial<NewProject>) => setForm(current => ({ ...current, ...patch }))
  const submit = (event: FormEvent) => { event.preventDefault(); if (!form.name.trim() || !form.due) return; create({ ...form, name: form.name.trim(), description: form.description.trim() }); close() }
  return <DialogShell icon={<FolderKanban size={18} />} title={t('project.title')} text={t('project.text')} close={close} onSubmit={submit} submitLabel={t('project.create')}>
    <label className="field"><span>{t('project.name')}</span><input required value={form.name} onChange={event => set({ name: event.target.value })} placeholder={t('project.namePlaceholder')} autoFocus /></label>
    <label className="field"><span>{t('project.description')}</span><textarea rows={2} value={form.description} onChange={event => set({ description: event.target.value })} /></label>
    <div className="field"><span>{t('project.due')}</span><DatePicker label={t('project.due')} value={form.due} onChange={due => set({ due })} /></div>
    <ColorPicker label={t('project.color')} name="project-color" value={form.color} onChange={color => set({ color })} />
  </DialogShell>
}

function NotificationsPanel({ close, markRead }: { close: () => void; markRead: () => void }) {
  const { notifications, session } = useWorkspaceData()
  const { t, tc, when } = useI18n()
  const ref = useDismiss(close)
  const items = notifications.filter(item => item.userId === session.userId)
  return <div className="popover notifications" ref={ref}>
    <div className="popover-title"><div><strong>{t('notif.title')}</strong><span>{t('notif.unread', { n: items.filter(item => !item.read).length })}</span></div><button className="btn ghost sm" onClick={markRead}>{t('notif.markRead')}</button></div>
    {items.length ? items.map(item => <article className={item.read ? '' : 'unread'} key={item.id}><i /><div><strong>{item.taskTitle ? t('notif.mentionTitle') : tc(item.title)}</strong><p>{item.taskTitle ? t('notif.mentionDetail', { task: tc(item.taskTitle) }) : tc(item.detail)}</p><time>{when(item.createdAt)}</time></div></article>) : <p className="empty">{t('notif.empty')}</p>}
  </div>
}

function PreferencesPanel({ close, update, exportWorkspace, importWorkspace }: { close: () => void; update: (value: { userId: string; taskUpdates: boolean; mentions: boolean; weeklyDigest: boolean }) => void; exportWorkspace: () => Promise<string>; importWorkspace: (serialized: string) => Promise<void> }) {
  const { preferences, session } = useWorkspaceData()
  const { t } = useI18n()
  const ref = useDismiss(close)
  const fileInput = useRef<HTMLInputElement>(null)
  const current = preferences.find(item => item.userId === session.userId) ?? { userId: session.userId, taskUpdates: true, mentions: true, weeklyDigest: false }
  const toggle = (key: 'taskUpdates' | 'mentions' | 'weeklyDigest') => update({ ...current, [key]: !current[key] })
  const backup = async () => downloadText('planora-workspace-backup.json', await exportWorkspace(), 'application/json')
  const restore = async (input: HTMLInputElement) => {
    const file = input.files?.[0]
    if (file) await importWorkspace(await file.text())
    input.value = '' // allow choosing the same file again
  }
  return <div className="popover preferences" ref={ref}>
    <div className="popover-title"><div><strong>{t('prefs.title')}</strong><span>{t('prefs.subtitle')}</span></div><button className="icon-btn" aria-label={t('action.close')} onClick={close}><X size={16} /></button></div>
    {(['taskUpdates', 'mentions', 'weeklyDigest'] as const).map(key => <button className="toggle-row" role="switch" aria-checked={current[key]} onClick={() => toggle(key)} key={key}><span><strong>{t(`prefs.${key}`)}</strong><small>{t(`prefs.${key}Hint`)}</small></span><i className={current[key] ? 'on' : ''}><b /></i></button>)}
    <div className="data-tools"><strong>{t('prefs.data')}</strong><p>{t('prefs.dataHint')}</p><div><button className="btn outline sm" onClick={backup}><Download size={14} />{t('prefs.backup')}</button><button className="btn outline sm" onClick={() => fileInput.current?.click()}><Upload size={14} />{t('prefs.restore')}</button></div><input ref={fileInput} type="file" accept="application/json,.json" hidden onChange={event => restore(event.target)} /></div>
  </div>
}

function AccountPage({ auth, saveUser, logout, lang, setLang, theme, setTheme }: { auth: Auth; saveUser: (user: User) => Promise<boolean>; logout: () => void; lang: Lang; setLang: (lang: Lang) => void; theme: Theme; setTheme: (theme: Theme) => void }) {
  const { users, session, tasks } = useWorkspaceData()
  const { t, tc } = useI18n()
  const me = users.find(user => user.id === session.userId) ?? users[0]
  const [profile, setProfile] = useState({ name: tc(me.name), jobTitle: tc(me.jobTitle), color: me.color })
  const [profileMessage, setProfileMessage] = useState<{ ok: boolean; text: string } | null>(null)
  const [password, setPassword] = useState({ current: '', next: '' })
  const [passwordMessage, setPasswordMessage] = useState<{ ok: boolean; text: string } | null>(null)
  const hasPassword = accountFor(me.id)?.hash != null
  const today = todayISO()
  const mine = tasks.filter(task => task.assignees.includes(me.code))
  const open = mine.filter(task => task.status !== 'Completed')
  const stats = [['account.openTasks', open.length], ['account.doneTasks', mine.length - open.length], ['account.overdueTasks', open.filter(task => task.due < today).length]] as const

  const saveProfile = async (event: FormEvent) => {
    event.preventDefault()
    const name = profile.name.trim()
    if (!name) { setProfileMessage({ ok: false, text: t('auth.nameRequired') }); return }
    // Untouched demo text keeps its original stored value so it stays translatable.
    const ok = await saveUser({ ...me, name: name === tc(me.name) ? me.name : name, jobTitle: profile.jobTitle.trim() === tc(me.jobTitle) ? me.jobTitle : profile.jobTitle.trim(), color: profile.color })
    setProfileMessage(ok ? { ok, text: t('account.saved') } : { ok, text: t('error.account') })
  }
  const savePassword = async (event: FormEvent) => {
    event.preventDefault()
    if (password.next.length < 8) { setPasswordMessage({ ok: false, text: t('auth.passwordShort') }); return }
    try {
      await changePassword(me.id, password.current, password.next)
      setPassword({ current: '', next: '' })
      setPasswordMessage({ ok: true, text: t('account.passwordChanged') })
    } catch (error) { setPasswordMessage({ ok: false, text: t(error instanceof Error ? error.message : 'error.account') }) }
  }
  const message = (value: { ok: boolean; text: string } | null) => value && <p className={value.ok ? 'form-ok' : 'form-error'} role={value.ok ? 'status' : 'alert'}>{value.text}</p>

  return <>
    <PageHeading title={t('nav.account')} subtitle={t('account.subtitle')} />
    <div className="account-grid">
      <div className="account-col">
        <form className="card account-card" onSubmit={saveProfile}>
          <CardTitle title={t('account.profile')} subtitle={t('account.profileHint')} />
          <div className="account-identity"><span className="avatar xl" style={{ background: profile.color }}>{me.code}</span><div><strong>{profile.name || tc(me.name)}</strong><span>{profile.jobTitle}</span></div></div>
          <div className="field-grid">
            <label className="field"><span>{t('auth.name')}</span><input value={profile.name} onChange={event => { setProfile({ ...profile, name: event.target.value }); setProfileMessage(null) }} autoComplete="name" /></label>
            <label className="field"><span>{t('auth.jobTitle')}</span><input value={profile.jobTitle} onChange={event => { setProfile({ ...profile, jobTitle: event.target.value }); setProfileMessage(null) }} /></label>
          </div>
          <label className="field"><span>{t('account.email')}</span><input value={auth.email} readOnly aria-describedby="email-hint" /><small id="email-hint" className="field-hint">{t('account.emailHint')}</small></label>
          <ColorPicker label={<><Palette size={14} />{t('account.color')}</>} name="avatar-color" value={profile.color} onChange={color => { setProfile({ ...profile, color }); setProfileMessage(null) }} />
          <div className="account-actions">{message(profileMessage)}<button type="submit" className="btn primary">{t('account.save')}</button></div>
        </form>

        <form className="card account-card" onSubmit={savePassword}>
          <CardTitle title={t('account.password')} subtitle={hasPassword ? t('account.passwordHint') : t('account.noPassword')} />
          <div className="field-grid">
            {hasPassword && <label className="field"><span>{t('account.current')}</span><input type="password" autoComplete="current-password" value={password.current} onChange={event => { setPassword({ ...password, current: event.target.value }); setPasswordMessage(null) }} /></label>}
            <label className="field"><span>{t('account.new')}</span><input type="password" autoComplete="new-password" value={password.next} onChange={event => { setPassword({ ...password, next: event.target.value }); setPasswordMessage(null) }} /></label>
          </div>
          <div className="account-actions">{message(passwordMessage)}<button type="submit" className="btn outline"><KeyRound size={15} />{t('account.updatePassword')}</button></div>
        </form>
      </div>

      <div className="account-col">
        <section className="card account-card">
          <CardTitle title={t('account.myWork')} />
          <div className="account-stats">{stats.map(([key, value]) => <div key={key}><strong className={key === 'account.overdueTasks' && value ? 'danger' : ''}>{value}</strong><span>{t(key)}</span></div>)}</div>
        </section>
        <section className="card account-card">
          <CardTitle title={t('account.appearance')} subtitle={t('account.appearanceHint')} />
          <div className="segmented" role="radiogroup" aria-label={t('account.theme')}>{(['light', 'dark'] as const).map(value => <button type="button" role="radio" aria-checked={theme === value} className={theme === value ? 'on' : ''} onClick={() => setTheme(value)} key={value}>{t(`account.${value}`)}</button>)}</div>
          <div className="account-row"><span>{t('account.language')}</span><LanguageSelect lang={lang} setLang={setLang} /></div>
        </section>
        <section className="card account-card">
          <CardTitle title={t('account.session')} />
          <p className="muted small">{t('account.signedInAs', { email: auth.email })}</p>
          <p className="muted small">{t('account.role', { role: t(`role.${session.role}`) })}</p>
          <button type="button" className="btn danger-solid" onClick={logout}><LogOut size={15} />{t('account.logout')}</button>
        </section>
      </div>
    </div>
  </>
}

export default function App() {
  const { snapshot, error, clearError, saveTask, deleteTask, moveTask, setRole, addComment, markNotificationsRead, updatePreferences, inviteMember, createCalendarEvent, saveProject, startSession, saveUser, exportWorkspace, importWorkspace, access } = useWorkspace()
  const [lang, setLang] = useState<Lang>(readLang)
  const i18n = useMemo(() => makeI18n(lang), [lang])
  const [hash, setHash] = useState(currentHash)
  const page = toPage(hash)
  const [theme, setTheme] = useState<Theme>(readTheme)
  const [auth, setAuth] = useState<Auth | null>(readAuth)
  const [selectedTask, setSelectedTask] = useState<{ task: Task; isNew: boolean } | null>(null)
  const [projectFilter, setProjectFilter] = useState('All')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [globalQuery, setGlobalQuery] = useState('')
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [preferencesOpen, setPreferencesOpen] = useState(false)
  const [dialog, setDialog] = useState<{ kind: 'invite' | 'project' } | { kind: 'event'; date: string } | null>(null)
  const globalSearchInput = useRef<HTMLInputElement>(null)

  useEffect(() => { document.documentElement.lang = lang; storeLang(lang) }, [lang])
  useEffect(() => {
    document.documentElement.dataset.theme = theme
    try { localStorage.setItem('planora.theme', theme) } catch { /* not persisted */ }
  }, [theme])
  useEffect(() => {
    const onHash = () => setHash(currentHash())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])
  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); setSearchOpen(true); globalSearchInput.current?.focus() }
      if (event.key === 'Escape' && document.activeElement === globalSearchInput.current) { setSearchOpen(false); globalSearchInput.current?.blur() }
    }
    window.addEventListener('keydown', handleShortcut)
    return () => window.removeEventListener('keydown', handleShortcut)
  }, [])

  const { t, tc } = i18n
  const go = (next: string) => {
    if (currentHash() !== next) window.history.pushState(null, '', `#${next}`)
    setHash(next)
    setSidebarOpen(false)
    window.scrollTo?.(0, 0)
  }
  const enter = async (next: Auth) => {
    await startSession(next.userId)
    storeAuth(next)
    setAuth(next)
    go('dashboard')
  }
  const login = async (email: string, password: string) => enter(await signIn(email, password))
  const demo = async () => enter(signInDemo())
  const signup = async (form: { name: string; email: string; jobTitle: string; password: string }) => {
    if (findAccount(form.email)) throw new Error('auth.emailTaken')
    const user = makeUser(form.name, form.jobTitle, snapshot?.users ?? [])
    if (!await saveUser(user, 'admin')) throw new Error('error.account')
    await enter(await signUp(normalizeEmail(form.email), form.password, user.id))
  }
  const logout = () => {
    storeAuth(null)
    setAuth(null)
    setSelectedTask(null)
    setDialog(null)
    go('home')
  }
  const shared = { lang, setLang, theme, setTheme, go }
  if (!auth || hash === 'home') {
    const view = !auth && (hash === 'login' || hash === 'signup')
      ? <AuthPage key={hash} mode={hash} onLogin={login} onSignup={signup} onDemo={demo} {...shared} />
      : <Landing signedIn={Boolean(auth)} onDemo={() => { demo().catch(() => go('login')) }} {...shared} />
    return <I18nContext.Provider value={i18n}>{view}</I18nContext.Provider>
  }
  if (!snapshot) return <I18nContext.Provider value={i18n}><div className="app-loading"><Logo /><strong>{t(error ?? 'app.loading')}</strong></div></I18nContext.Provider>

  const { tasks, projects, session, users } = snapshot
  const currentUser = users.find(user => user.id === session.userId) ?? users[0]
  const unread = snapshot.notifications.filter(item => item.userId === session.userId && !item.read).length
  const openCount = tasks.filter(task => task.status !== 'Completed').length
  const newTask = (status: Status = 'Backlog') => {
    const project = projects.find(item => item.id === projectFilter) ?? projects[0]
    if (!access.manageTasks || !project) return
    setSelectedTask({ isNew: true, task: { id: Math.max(0, ...tasks.map(task => task.id)) + 1, workspaceId: snapshot.workspace.id, projectId: project.id, project: project.name, title: '', status, priority: 'Medium', due: addDays(todayISO(), 7), assignees: [currentUser.code], comments: 0, files: 0, description: '', order: tasks.filter(task => task.status === status).length, updatedAt: new Date().toISOString() } })
  }
  // Merge onto the latest stored task so counters changed while the modal was open (comments, files) are kept.
  const saveFromModal = (draft: Task) => {
    const latest = tasks.find(task => task.id === draft.id)
    const order = latest && latest.status !== draft.status ? tasks.filter(task => task.status === draft.status).length : draft.order
    saveTask({ ...draft, comments: latest?.comments ?? draft.comments, files: latest?.files ?? draft.files, order })
  }
  const createProject = (form: NewProject) => {
    const icon = form.name.split(/\s+/).map(word => word[0]).join('').slice(0, 2).toUpperCase()
    saveProject({ id: `prj_${Date.now()}`, workspaceId: snapshot.workspace.id, name: form.name, description: form.description, icon, color: form.color, due: form.due, memberCodes: [currentUser.code] })
  }
  const selectPage = (next: Page) => go(next)
  const openProject = (id: string) => { setProjectFilter(id); selectPage('tasks') }
  const openTask = (task: Task) => setSelectedTask({ task, isNew: false })
  const closeSearch = () => { setSearchOpen(false); setGlobalQuery('') }

  return <I18nContext.Provider value={i18n}><WorkspaceDataContext.Provider value={snapshot}><div className="app-shell">
    <aside className={`sidebar${sidebarOpen ? ' open' : ''}`}>
      <div className="brand"><span className="logo"><Logo /></span><div><strong>Planora</strong><small>{tc(snapshot.workspace.name)}</small></div><button className="icon-btn mobile-close" tabIndex={sidebarOpen ? 0 : -1} aria-label={t('action.closeMenu')} onClick={() => setSidebarOpen(false)}><X size={18} /></button></div>
      <nav>{(['overview', 'work', 'organization'] as const).map(section => <div className="nav-section" key={section}><p>{t(`nav.section.${section}`)}</p>
        {navigation.filter(item => item.section === section).map(({ id, icon: Icon }) => <button className={page === id ? 'active' : ''} aria-current={page === id ? 'page' : undefined} onClick={() => { setProjectFilter('All'); selectPage(id) }} key={id}><Icon size={17} /><span>{t(`nav.${id}`)}</span>{id === 'tasks' && <span className="nav-count">{openCount}</span>}</button>)}
      </div>)}</nav>
      <div className="sidebar-bottom">
        <button className={`nav-link${preferencesOpen ? ' active' : ''}`} data-popover-trigger onClick={() => setPreferencesOpen(value => !value)}><Settings size={17} /><span>{t('nav.settings')}</span></button>
        <button className={`profile${page === 'account' ? ' active' : ''}`} onClick={() => selectPage('account')} aria-label={`${t('nav.account')}: ${tc(currentUser.name)}`}><Avatar code={currentUser.code} /><div><strong>{tc(currentUser.name)}</strong><span>{tc(currentUser.jobTitle)}</span></div><UserRound size={16} className="profile-icon" /></button>
      </div>
    </aside>
    {sidebarOpen && <button className="sidebar-overlay" onClick={() => setSidebarOpen(false)} aria-label={t('action.closeMenu')} />}
    <main>
      <header className="topbar">
        <button className="icon-btn menu-button" aria-label={t('action.openMenu')} onClick={() => setSidebarOpen(true)}><Menu size={20} /></button>
        <div className="breadcrumb"><span>{tc(snapshot.workspace.name)}</span><ChevronRight size={14} /><strong>{t(`nav.${page}`)}</strong></div>
        <div className={`global-search${searchOpen ? ' open' : ''}`}>
          <Search size={15} />
          <input ref={globalSearchInput} aria-label={t('search.label')} value={globalQuery} onChange={event => setGlobalQuery(event.target.value)} placeholder={t('search.placeholder')} onFocus={() => setSearchOpen(true)} onBlur={() => window.setTimeout(() => setSearchOpen(false), 120)} />
          <kbd>{isMac ? '⌘K' : 'Ctrl K'}</kbd>
          {searchOpen && <GlobalSearchResults query={globalQuery} openTask={openTask} openProject={openProject} openPage={selectPage} close={closeSearch} />}
        </div>
        <div className="topbar-actions">
          <LanguageSelect lang={lang} setLang={setLang} />
          <Dropdown className="compact access" prefix={t('topbar.access')} label={t('topbar.access')} value={session.role} onChange={setRole} options={(['admin', 'member', 'viewer'] as const).map(value => ({ value, label: t(`role.${value}`) }))} />
          <ThemeToggle theme={theme} setTheme={setTheme} />
          <button className="icon-btn bell" data-popover-trigger onClick={() => setNotificationsOpen(value => !value)} aria-label={t('topbar.notifications')} aria-expanded={notificationsOpen}><Bell size={18} />{unread > 0 && <i />}</button>
          {notificationsOpen && <NotificationsPanel close={() => setNotificationsOpen(false)} markRead={markNotificationsRead} />}
        </div>
      </header>
      <div className="content">
        {error && <div className="alert" role="alert"><AlertTriangle size={16} /><span>{t(error)}</span><button className="icon-btn" aria-label={t('action.dismiss')} onClick={clearError}><X size={15} /></button></div>}
        {session.role === 'viewer' && <div className="access-banner"><CircleDot size={15} />{t('banner.viewer')}</div>}
        {page === 'dashboard' && <Dashboard openTask={openTask} newTask={() => newTask()} goTo={selectPage} canEdit={access.manageTasks} />}
        {page === 'projects' && <Projects newProject={() => setDialog({ kind: 'project' })} openProject={openProject} canEdit={access.manageTasks} />}
        {page === 'tasks' && <Tasks openTask={openTask} newTask={() => newTask()} canEdit={access.manageTasks} projectFilter={projectFilter} setProjectFilter={setProjectFilter} />}
        {page === 'kanban' && <Kanban moveTask={moveTask} openTask={openTask} newTask={newTask} canEdit={access.manageTasks} />}
        {page === 'calendar' && <CalendarPage openTask={openTask} newEvent={date => setDialog({ kind: 'event', date })} canEdit={access.manageTasks} />}
        {page === 'team' && <TeamPage invite={() => setDialog({ kind: 'invite' })} canInvite={access.manageMembers} />}
        {page === 'reports' && <Reports canExport={access.exportReports} />}
        {page === 'account' && <AccountPage key={currentUser.id} auth={auth} saveUser={saveUser} logout={logout} lang={lang} setLang={setLang} theme={theme} setTheme={setTheme} />}
      </div>
    </main>
    {selectedTask && <TaskModal key={selectedTask.task.id} task={selectedTask.task} isNew={selectedTask.isNew} close={() => setSelectedTask(null)} save={saveFromModal} remove={deleteTask} addComment={addComment} readOnly={!access.manageTasks} />}
    {dialog?.kind === 'invite' && <InviteModal close={() => setDialog(null)} invite={inviteMember} />}
    {dialog?.kind === 'event' && <EventModal initialDate={dialog.date} close={() => setDialog(null)} create={createCalendarEvent} />}
    {dialog?.kind === 'project' && <ProjectModal close={() => setDialog(null)} create={createProject} />}
    {preferencesOpen && <PreferencesPanel close={() => setPreferencesOpen(false)} update={updatePreferences} exportWorkspace={exportWorkspace} importWorkspace={importWorkspace} />}
  </div></WorkspaceDataContext.Provider></I18nContext.Provider>
}
