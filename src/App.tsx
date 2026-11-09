import { createContext, useContext, useState, type DragEvent, type FormEvent } from 'react'
import {
  Bell, CalendarDays, Check, CheckCircle2, ChevronDown, ChevronLeft, ChevronRight,
  CircleDot, Clock3, FolderKanban, Gauge, LayoutDashboard, ListChecks, Menu, MessageSquare,
  MoreHorizontal, Plus, Search, Settings, SlidersHorizontal, Sparkles, TrendingUp,
  Users, X, BarChart3, Paperclip, ArrowUpRight, Target, Layers3,
} from 'lucide-react'
import { useWorkspace } from './data/useWorkspace'
import type { Task, TaskPriority as Priority, TaskStatus as Status, WorkspaceRole, WorkspaceSnapshot } from './data/types'

type Page = 'Dashboard' | 'Projects' | 'Tasks' | 'Kanban' | 'Calendar' | 'Team' | 'Reports'

const WorkspaceDataContext = createContext<WorkspaceSnapshot | null>(null)
function useWorkspaceData() {
  const value = useContext(WorkspaceDataContext)
  if (!value) throw new Error('Workspace data is unavailable')
  return value
}

const navigation: { label: Page; icon: typeof Gauge }[] = [
  { label: 'Dashboard', icon: LayoutDashboard }, { label: 'Projects', icon: FolderKanban },
  { label: 'Tasks', icon: ListChecks }, { label: 'Kanban', icon: Layers3 },
  { label: 'Calendar', icon: CalendarDays }, { label: 'Team', icon: Users },
  { label: 'Reports', icon: BarChart3 },
]

function Avatar({ code, small = false }: { code: string; small?: boolean }) {
  const person = useWorkspaceData().users.find(user => user.code === code)
  return <span className={`avatar ${small ? 'small' : ''}`} style={{ background: person?.color }} title={person?.name}>{code}</span>
}

function AvatarStack({ codes }: { codes: string[] }) {
  return <div className="avatar-stack">{codes.map(code => <Avatar key={code} code={code} small />)}</div>
}

function PriorityBadge({ priority }: { priority: Priority }) {
  return <span className={`badge priority ${priority.toLowerCase()}`}><span />{priority}</span>
}

function EmptyAction({ onClick, label = 'New project' }: { onClick: () => void; label?: string }) {
  return <button className="primary-button" onClick={onClick}><Plus size={17} />{label}</button>
}

function Dashboard({ tasks, openTask, newTask }: { tasks: Task[]; openTask: (task: Task) => void; newTask: () => void }) {
  const { projects } = useWorkspaceData()
  const done = tasks.filter(task => task.status === 'Completed').length
  return <>
    <div className="page-heading"><div><p className="eyebrow">MONDAY, NOVEMBER 9</p><h1>Good morning, Leyla</h1><p>Here’s what’s happening across your workspace today.</p></div><EmptyAction onClick={newTask} label="Add task" /></div>
    <section className="stat-grid">
      {[
        ['Active projects', '8', '+2 this month', FolderKanban, 'indigo'],
        ['Tasks completed', `${done + 62}`, '+12% from last week', CheckCircle2, 'emerald'],
        ['Team productivity', '86%', '+4.2% this month', TrendingUp, 'blue'],
        ['Hours tracked', '164h', '82% of capacity', Clock3, 'amber'],
      ].map(([label, value, note, Icon, tone]) => <article className="stat-card" key={String(label)}><div className={`stat-icon ${tone}`}><Icon size={20} /></div><div><span>{label as string}</span><strong>{value as string}</strong><small>{note as string}</small></div></article>)}
    </section>
    <div className="dashboard-grid">
      <section className="panel activity-panel">
        <div className="panel-title"><div><h2>Project activity</h2><p>Tasks completed over the last 7 days</p></div><button className="select-button">This week <ChevronDown size={15} /></button></div>
        <div className="chart-wrap"><div className="y-labels"><span>30</span><span>20</span><span>10</span><span>0</span></div><div className="bar-chart">{[42, 61, 48, 76, 68, 88, 58].map((height, index) => <div className="bar-column" key={index}><div className="bar-track"><div className={`bar ${index === 5 ? 'active' : ''}`} style={{ height: `${height}%` }} /></div><span>{['Mon','Tue','Wed','Thu','Fri','Sat','Sun'][index]}</span></div>)}</div></div>
      </section>
      <section className="panel progress-panel">
        <div className="panel-title"><div><h2>Overall progress</h2><p>Across all projects</p></div><button className="icon-button"><MoreHorizontal size={19} /></button></div>
        <div className="donut" style={{ '--progress': '76%' } as React.CSSProperties}><div><strong>76%</strong><span>completed</span></div></div>
        <div className="legend"><span><i className="complete" />Completed <b>62</b></span><span><i className="progress" />In progress <b>19</b></span><span><i className="todo" />To do <b>11</b></span></div>
      </section>
    </div>
    <div className="dashboard-grid lower">
      <section className="panel">
        <div className="panel-title"><div><h2>Active projects</h2><p>Projects that need your attention</p></div><button className="text-button">View all <ArrowUpRight size={15} /></button></div>
        <div className="project-list">{projects.slice(0,3).map(project => <div className="project-row" key={project.name}><span className="project-icon" style={{ color: project.color, background: `${project.color}15` }}>{project.icon}</span><div className="project-row-main"><div><strong>{project.name}</strong><span>{project.taskCount} tasks · Due {project.due}</span></div><div className="progress-line"><i style={{ width: `${project.progress}%`, background: project.color }} /></div></div><b>{project.progress}%</b><AvatarStack codes={project.memberCodes} /></div>)}</div>
      </section>
      <section className="panel">
        <div className="panel-title"><div><h2>Upcoming tasks</h2><p>Your next deadlines</p></div><button className="text-button">View tasks <ArrowUpRight size={15} /></button></div>
        <div className="upcoming-list">{tasks.filter(task => task.status !== 'Completed').slice(0,4).map(task => <button className="upcoming-row" key={task.id} onClick={() => openTask(task)}><span className="task-check" /><span><strong>{task.title}</strong><small>{task.project}</small></span><time className={task.due === 'Today' ? 'today' : ''}>{task.due}</time></button>)}</div>
      </section>
    </div>
  </>
}

function Projects({ newTask }: { newTask: () => void }) {
  const { projects } = useWorkspaceData()
  return <><div className="page-heading"><div><h1>Projects</h1><p>Manage your team’s work and keep every initiative on track.</p></div><EmptyAction onClick={newTask} /></div>
    <div className="toolbar"><div className="segmented"><button className="active">All projects <span>8</span></button><button>Active <span>5</span></button><button>Completed <span>3</span></button></div><button className="select-button"><SlidersHorizontal size={15} /> Filter</button></div>
    <section className="project-grid">{projects.map(project => <article className="project-card" key={project.name}><div className="project-card-top"><span className="project-icon large" style={{ color: project.color, background: `${project.color}15` }}>{project.icon}</span><button className="icon-button"><MoreHorizontal size={18} /></button></div><h3>{project.name}</h3><p>Coordinate planning, design, and delivery milestones with the project team.</p><div className="project-meta"><span><ListChecks size={15} /> {project.taskCount} tasks</span><span><CalendarDays size={15} /> {project.due}</span></div><div className="project-progress"><div><span>Progress</span><b>{project.progress}%</b></div><div className="progress-line"><i style={{ width: `${project.progress}%`, background: project.color }} /></div></div><div className="project-footer"><AvatarStack codes={project.memberCodes} /><button className="round-add"><Plus size={15} /></button></div></article>)}</section>
  </>
}

function Tasks({ tasks, openTask, newTask }: { tasks: Task[]; openTask: (task: Task) => void; newTask: () => void }) {
  const [query, setQuery] = useState('')
  const filtered = tasks.filter(task => `${task.title} ${task.project}`.toLowerCase().includes(query.toLowerCase()))
  return <><div className="page-heading"><div><h1>Tasks</h1><p>Review, prioritize, and manage work across every project.</p></div><EmptyAction onClick={newTask} label="Add task" /></div>
    <div className="task-toolbar"><label className="search-box"><Search size={17} /><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search tasks..." /></label><div><button className="select-button"><SlidersHorizontal size={15} /> Filter</button><button className="select-button">Sort by <ChevronDown size={15} /></button></div></div>
    <section className="panel table-panel"><div className="task-table header"><span>Task</span><span>Project</span><span>Status</span><span>Priority</span><span>Due date</span><span>Assignee</span><span /></div>{filtered.map(task => <button className="task-table row" key={task.id} onClick={() => openTask(task)}><span className="task-title"><i className={task.status === 'Completed' ? 'checked' : ''}>{task.status === 'Completed' && <Check size={12} />}</i><b>{task.title}</b></span><span>{task.project}</span><span><i className={`status-dot ${task.status.toLowerCase().replace(' ', '-')}`} />{task.status}</span><span><PriorityBadge priority={task.priority} /></span><span>{task.due}</span><span><AvatarStack codes={task.assignees} /></span><span><MoreHorizontal size={17} /></span></button>)}{!filtered.length && <div className="empty-state">No tasks match “{query}”.</div>}</section>
  </>
}

function Kanban({ tasks, moveTask, openTask, newTask }: { tasks: Task[]; moveTask: (id: number, status: Status) => void; openTask: (task: Task) => void; newTask: () => void }) {
  const columns: Status[] = ['Backlog', 'In Progress', 'Review', 'Completed']
  const [dragging, setDragging] = useState<number | null>(null)
  const drop = (event: DragEvent, status: Status) => { event.preventDefault(); if (dragging !== null) moveTask(dragging, status); setDragging(null) }
  return <><div className="page-heading"><div><h1>Kanban board</h1><p>Move work through each stage and keep delivery flowing.</p></div><EmptyAction onClick={newTask} label="Add task" /></div>
    <div className="toolbar"><div className="board-project"><span className="project-icon" style={{ color: '#4f46e5', background: '#eef2ff' }}>WP</span><div><strong>All projects</strong><small>Combined workspace</small></div><ChevronDown size={16} /></div><div className="board-members"><AvatarStack codes={['LN','AM','RK','TS']} /><button className="round-add"><Plus size={15} /></button><button className="select-button"><SlidersHorizontal size={15} /> Filter</button></div></div>
    <section className="kanban-board">{columns.map(status => { const columnTasks = tasks.filter(task => task.status === status).sort((a, b) => a.order - b.order); return <div className={`kanban-column ${dragging !== null ? 'drag-active' : ''}`} key={status} onDragOver={e => e.preventDefault()} onDrop={e => drop(e, status)}><div className="column-title"><div><i className={status.toLowerCase().replace(' ', '-')} /><strong>{status}</strong><span>{columnTasks.length}</span></div><button className="icon-button" onClick={newTask}><Plus size={17} /></button></div><div className="kanban-tasks">{columnTasks.map(task => <article className="kanban-card" draggable onDragStart={() => setDragging(task.id)} onDragEnd={() => setDragging(null)} onClick={() => openTask(task)} key={task.id}><div className="kanban-card-top"><PriorityBadge priority={task.priority} /><button className="icon-button"><MoreHorizontal size={17} /></button></div><h3>{task.title}</h3><p>{task.project}</p><div className="kanban-due"><CalendarDays size={14} /><span className={task.due === 'Today' ? 'urgent' : ''}>{task.due}</span></div><div className="kanban-card-footer"><AvatarStack codes={task.assignees} /><div><span><MessageSquare size={14} />{task.comments}</span><span><Paperclip size={14} />{task.files}</span></div></div></article>)}</div></div> })}</section>
  </>
}

function CalendarPage({ tasks, openTask }: { tasks: Task[]; openTask: (task: Task) => void }) {
  const { projects } = useWorkspaceData()
  const days = Array.from({ length: 35 }, (_, i) => i < 5 ? 27 + i : i - 4)
  const events: Record<number, Task[]> = { 5: [tasks[7]], 7: [tasks[6]], 11: [tasks[2]], 12: [tasks[5]], 14: [tasks[0]], 16: [tasks[1]], 18: [tasks[3]], 20: [tasks[4]] }
  return <><div className="page-heading"><div><h1>Calendar</h1><p>See deadlines and milestones across your workspace.</p></div><EmptyAction onClick={() => undefined} label="Add event" /></div>
    <section className="panel calendar-panel"><div className="calendar-top"><div><button className="icon-button"><ChevronLeft size={18} /></button><button className="icon-button"><ChevronRight size={18} /></button><h2>November 2026</h2><button className="select-button">Today</button></div><div className="segmented small"><button>Week</button><button className="active">Month</button><button>Agenda</button></div></div><div className="calendar-grid week"><span>Sun</span><span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span></div><div className="calendar-grid days">{days.map((day,index) => <div className={`calendar-day ${index < 5 ? 'muted' : ''} ${day === 9 && index > 5 ? 'current' : ''}`} key={index}><b>{day}</b>{events[day]?.map(task => <button onClick={() => openTask(task)} key={task.id} style={{ borderLeftColor: projects.find(p => p.name === task.project)?.color }}>{task.title}</button>)}</div>)}</div></section>
  </>
}

function TeamPage() {
  const { users } = useWorkspaceData()
  return <><div className="page-heading"><div><h1>Team</h1><p>Manage members, roles, and workload across Planora.</p></div><EmptyAction onClick={() => undefined} label="Invite member" /></div>
    <section className="team-summary"><article><span className="stat-icon indigo"><Users size={20} /></span><div><strong>24</strong><small>Team members</small></div></article><article><span className="stat-icon emerald"><CheckCircle2 size={20} /></span><div><strong>18</strong><small>Active this week</small></div></article><article><span className="stat-icon blue"><Target size={20} /></span><div><strong>82%</strong><small>Average capacity</small></div></article></section>
    <section className="team-grid">{users.map((person, index) => <article className="member-card" key={person.id}><div className="member-top"><Avatar code={person.code} /><span className="online" /><button className="icon-button"><MoreHorizontal size={18} /></button></div><h3>{person.name}</h3><p>{person.jobTitle}</p><div className="capacity"><div><span>Weekly capacity</span><b>{[84,72,91,78,65,88][index]}%</b></div><div className="progress-line"><i style={{ width: `${[84,72,91,78,65,88][index]}%`, background: person.color }} /></div></div><div className="member-stats"><span><b>{[12,9,14,8,11,10][index]}</b> tasks</span><span><b>{[4,3,6,2,5,4][index]}</b> projects</span></div></article>)}</section>
  </>
}

function Reports() {
  const { projects } = useWorkspaceData()
  return <><div className="page-heading"><div><h1>Reports</h1><p>Understand delivery health and team performance.</p></div><button className="primary-button"><ArrowUpRight size={17} /> Export report</button></div>
    <section className="stat-grid reports">{[['Completion rate','84%','+8.4%'],['Avg. cycle time','3.2 days','−0.6 days'],['On-time delivery','91%','+3.1%'],['Team utilization','82%','+1.8%']].map(([a,b,c]) => <article className="report-stat" key={a}><span>{a}</span><strong>{b}</strong><small><TrendingUp size={13} />{c} vs last month</small></article>)}</section>
    <div className="dashboard-grid report-grid"><section className="panel"><div className="panel-title"><div><h2>Task completion</h2><p>Completed versus created tasks</p></div><button className="select-button">Last 6 months <ChevronDown size={15} /></button></div><div className="line-chart"><svg viewBox="0 0 700 260" preserveAspectRatio="none"><g className="grid-lines"><line x1="0" y1="40" x2="700" y2="40"/><line x1="0" y1="100" x2="700" y2="100"/><line x1="0" y1="160" x2="700" y2="160"/><line x1="0" y1="220" x2="700" y2="220"/></g><polyline className="line secondary" points="0,190 140,165 280,180 420,125 560,140 700,90"/><polyline className="line primary" points="0,205 140,185 280,150 420,145 560,105 700,55"/></svg><div className="chart-months"><span>Jun</span><span>Jul</span><span>Aug</span><span>Sep</span><span>Oct</span><span>Nov</span></div></div><div className="report-legend"><span><i className="indigo-dot" />Completed</span><span><i className="gray-dot" />Created</span></div></section><section className="panel"><div className="panel-title"><div><h2>Workload by project</h2><p>Current task distribution</p></div></div><div className="workload-list">{projects.map((project,index) => <div key={project.name}><div><span><i style={{ background: project.color }} />{project.name}</span><b>{[32,26,23,19][index]}%</b></div><div className="progress-line"><i style={{ width: `${[32,26,23,19][index]}%`, background: project.color }} /></div></div>)}</div></section></div>
  </>
}

function TaskModal({ task, close, save, readOnly }: { task: Task; close: () => void; save: (task: Task) => void; readOnly: boolean }) {
  const { projects } = useWorkspaceData()
  const [draft, setDraft] = useState(task)
  const submit = (event: FormEvent) => { event.preventDefault(); save(draft); close() }
  return <div className="modal-backdrop" onMouseDown={close}><form className={`task-modal ${readOnly ? 'readonly' : ''}`} onSubmit={submit} onMouseDown={e => e.stopPropagation()}><div className="modal-header"><div><span className="task-id">TASK-{draft.id.toString().padStart(3,'0')}</span><h2>{draft.id > 100 ? 'Create task' : 'Task details'}</h2></div><button type="button" className="icon-button" onClick={close}><X size={20} /></button></div><div className="modal-body">{readOnly && <div className="permission-note">Viewer access · task details are read-only</div>}<label className="field"><span>Task name</span><input value={draft.title} onChange={e => setDraft({...draft, title: e.target.value})} autoFocus /></label><label className="field"><span>Description</span><textarea value={draft.description} onChange={e => setDraft({...draft, description: e.target.value})} rows={4} /></label><div className="field-grid"><label className="field"><span>Status</span><select value={draft.status} onChange={e => setDraft({...draft, status: e.target.value as Status})}>{['Backlog','In Progress','Review','Completed'].map(value => <option key={value}>{value}</option>)}</select></label><label className="field"><span>Priority</span><select value={draft.priority} onChange={e => setDraft({...draft, priority: e.target.value as Priority})}>{['Low','Medium','High'].map(value => <option key={value}>{value}</option>)}</select></label><label className="field"><span>Project</span><select value={draft.projectId} onChange={e => { const project = projects.find(item => item.id === e.target.value)!; setDraft({...draft, projectId: project.id, project: project.name}) }}>{projects.map(project => <option value={project.id} key={project.id}>{project.name}</option>)}</select></label><label className="field"><span>Due date</span><input value={draft.due} onChange={e => setDraft({...draft, due: e.target.value})} /></label></div><div className="assignee-field"><span>Assigned members</span><div><AvatarStack codes={draft.assignees} /><button type="button" className="round-add"><Plus size={15} /></button></div></div></div><div className="modal-footer"><button type="button" className="secondary-button" onClick={close}>Cancel</button>{!readOnly && <button className="primary-button">Save task</button>}</div></form></div>
}

export default function App() {
  const { snapshot, error, clearError, saveTask, moveTask, setRole, access } = useWorkspace()
  const [page, setPage] = useState<Page>('Dashboard')
  const [selectedTask, setSelectedTask] = useState<Task | null>(null)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  if (!snapshot) return <div className="app-loading"><Sparkles size={25} /><strong>Loading Planora</strong></div>
  const { tasks, projects, session, users } = snapshot
  const currentUser = users.find(user => user.id === session.userId) ?? users[0]
  const completed = tasks.filter(task => task.status === 'Completed').length
  const newTask = () => { if (access.manageTasks) setSelectedTask({ id: Date.now(), workspaceId: snapshot.workspace.id, projectId: projects[0].id, title: 'Untitled task', project: projects[0].name, status: 'Backlog', priority: 'Medium', due: 'Nov 20', assignees: [currentUser.code], comments: 0, files: 0, description: '', order: tasks.filter(task => task.status === 'Backlog').length, updatedAt: new Date().toISOString() }) }
  const selectPage = (next: Page) => { setPage(next); setSidebarOpen(false) }

  return <WorkspaceDataContext.Provider value={snapshot}><div className="app-shell">
    <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}><div className="brand"><span><Sparkles size={20} /></span>Planora<button className="mobile-close" onClick={() => setSidebarOpen(false)}><X size={20} /></button></div><nav>{navigation.map(({label,icon:Icon}) => <button className={page === label ? 'active' : ''} onClick={() => selectPage(label)} key={label}><Icon size={19} />{label}{label === 'Tasks' && <span className="nav-count">{tasks.length - completed}</span>}</button>)}</nav><div className="sidebar-bottom"><div className="upgrade-card"><span><Sparkles size={17} /></span><strong>Unlock more with Pro</strong><p>Advanced reports and unlimited projects.</p><button>View plans</button></div><button className="settings-link"><Settings size={19} />Settings</button><div className="profile"><Avatar code={currentUser.code} /><div><strong>{currentUser.name}</strong><span>Workspace {session.role}</span></div><ChevronDown size={16} /></div></div></aside>
    {sidebarOpen && <button className="sidebar-overlay" onClick={() => setSidebarOpen(false)} aria-label="Close menu" />}
    <main><header className="topbar"><button className="menu-button" onClick={() => setSidebarOpen(true)}><Menu size={21} /></button><div className={`global-search ${searchOpen ? 'open' : ''}`}><Search size={18} /><input placeholder="Search projects, tasks, or people..." onFocus={() => setSearchOpen(true)} onBlur={() => setSearchOpen(false)} /><kbd>⌘ K</kbd></div><div className="topbar-actions"><label className="role-switcher"><span>Access</span><select value={session.role} onChange={event => setRole(event.target.value as WorkspaceRole)}><option value="admin">Admin</option><option value="member">Member</option><option value="viewer">Viewer</option></select></label><button className="icon-button notification"><Bell size={19} /><i /></button><button className="help-button">?</button><div className="topbar-profile"><Avatar code={currentUser.code} small /><ChevronDown size={15} /></div></div></header>{error && <button className="data-error" onClick={clearError}>{error}<X size={15} /></button>}<div className="content">{session.role === 'viewer' && <div className="access-banner"><CircleDot size={16} />You are viewing this workspace with read-only access.</div>}{page === 'Dashboard' && <Dashboard tasks={tasks} openTask={setSelectedTask} newTask={newTask} />}{page === 'Projects' && <Projects newTask={newTask} />}{page === 'Tasks' && <Tasks tasks={tasks} openTask={setSelectedTask} newTask={newTask} />}{page === 'Kanban' && <Kanban tasks={tasks} moveTask={moveTask} openTask={setSelectedTask} newTask={newTask} />}{page === 'Calendar' && <CalendarPage tasks={tasks} openTask={setSelectedTask} />}{page === 'Team' && <TeamPage />}{page === 'Reports' && <Reports />}</div></main>
    {selectedTask && <TaskModal task={selectedTask} close={() => setSelectedTask(null)} save={saveTask} readOnly={!access.manageTasks} />}
  </div></WorkspaceDataContext.Provider>
}
