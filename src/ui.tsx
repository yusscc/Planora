import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent as ReactKeyboardEvent, type ReactNode, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import { CalendarDays, Check, ChevronDown, ChevronLeft, ChevronRight, Moon, Sun } from 'lucide-react'
import { addDays, monthGrid, todayISO } from './dates'
import { languages, useI18n, type Lang } from './i18n'
import { PALETTE, type Theme } from './theme'

export function Logo() {
  return <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><rect x="3" y="4" width="5" height="16" rx="1.5" fill="currentColor" /><rect x="10" y="4" width="5" height="11" rx="1.5" fill="currentColor" opacity=".72" /><rect x="17" y="4" width="4" height="6" rx="1.5" fill="currentColor" opacity=".45" /></svg>
}

export function ThemeToggle({ theme, setTheme }: { theme: Theme; setTheme: (theme: Theme) => void }) {
  const { t } = useI18n()
  const label = t(theme === 'dark' ? 'topbar.lightTheme' : 'topbar.darkTheme')
  return <button type="button" className="icon-btn" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} aria-label={label} title={label}>{theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}</button>
}

/**
 * A floating panel anchored under (or above, when there is no room) its trigger.
 * Rendered in a portal so modals, scroll areas and blurred headers cannot clip it.
 */
function Floating({ anchor, open, onClose, className, children }: { anchor: RefObject<HTMLElement | null>; open: boolean; onClose: () => void; className: string; children: ReactNode }) {
  const panel = useRef<HTMLDivElement>(null)
  const [style, setStyle] = useState<CSSProperties>({ visibility: 'hidden' })
  useLayoutEffect(() => {
    if (!open || !anchor.current || !panel.current) return
    const rect = anchor.current.getBoundingClientRect()
    const { offsetWidth: width, offsetHeight: height } = panel.current
    const gap = 6
    const below = window.innerHeight - rect.bottom - gap
    const top = below >= height || below >= rect.top ? rect.bottom + gap : Math.max(8, rect.top - gap - height)
    const left = Math.max(8, Math.min(rect.left, window.innerWidth - Math.max(width, rect.width) - 8))
    setStyle({ top, left, minWidth: rect.width, maxHeight: Math.max(160, Math.max(below, rect.top - gap) - 8) })
  }, [open, anchor])
  useEffect(() => {
    if (!open) return
    const onDown = (event: MouseEvent) => {
      const target = event.target as Node
      if (!panel.current?.contains(target) && !anchor.current?.contains(target)) onClose()
    }
    // Any page or modal scroll would leave the panel floating in the wrong place.
    const onScroll = (event: Event) => { if (!panel.current?.contains(event.target as Node)) onClose() }
    document.addEventListener('mousedown', onDown)
    window.addEventListener('scroll', onScroll, true)
    window.addEventListener('resize', onClose)
    return () => { document.removeEventListener('mousedown', onDown); window.removeEventListener('scroll', onScroll, true); window.removeEventListener('resize', onClose) }
  }, [open, onClose, anchor])
  if (!open) return null
  return createPortal(<div ref={panel} className={`floating ${className}`} style={style}>{children}</div>, document.body)
}

/** Floating panels are positioned (and made visible) after their first paint, so focus waits a frame. */
function focusNextFrame(target: () => HTMLElement | null | undefined) {
  requestAnimationFrame(() => target()?.focus({ preventScroll: true }))
}

export type Option<T extends string> = { value: T; label: string; hint?: ReactNode; icon?: ReactNode }

/** App-styled replacement for `<select>`: a combobox button with a keyboard-friendly listbox. */
export function Dropdown<T extends string>({ label, value, options, onChange, prefix, icon, className = '', disabled = false }: {
  label: string
  value: T
  options: Option<T>[]
  onChange: (value: T) => void
  /** Short visible caption shown before the value, e.g. "Status". */
  prefix?: string
  icon?: ReactNode
  className?: string
  disabled?: boolean
}) {
  const id = useId()
  const button = useRef<HTMLButtonElement>(null)
  const list = useRef<HTMLUListElement>(null)
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const selected = options.find(option => option.value === value) ?? options[0]
  const close = () => setOpen(false)
  const show = (index = Math.max(0, options.indexOf(selected))) => { setActive(index); setOpen(true) }
  const pick = (index: number) => { onChange(options[index].value); setOpen(false); button.current?.focus() }
  useEffect(() => { if (open) focusNextFrame(() => list.current) }, [open])
  useEffect(() => {
    // Scroll only inside the menu; scrolling the page would close it.
    const item = list.current?.querySelector<HTMLElement>('[data-active="true"]')
    const box = item?.closest<HTMLElement>('.floating')
    if (!open || !item || !box) return
    if (item.offsetTop < box.scrollTop) box.scrollTop = item.offsetTop
    else if (item.offsetTop + item.offsetHeight > box.scrollTop + box.clientHeight) box.scrollTop = item.offsetTop + item.offsetHeight - box.clientHeight
  }, [open, active])

  const onButtonKey = (event: ReactKeyboardEvent) => {
    if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(event.key)) { event.preventDefault(); show() }
  }
  const onListKey = (event: ReactKeyboardEvent) => {
    const last = options.length - 1
    const moves: Record<string, number> = { ArrowDown: Math.min(last, active + 1), ArrowUp: Math.max(0, active - 1), Home: 0, End: last }
    if (event.key in moves) { event.preventDefault(); setActive(moves[event.key]) }
    else if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); pick(active) }
    else if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); close(); button.current?.focus() }
    else if (event.key === 'Tab') close()
    else if (event.key.length === 1) {
      // Type-ahead: jump to the next option starting with the typed letter.
      const letter = event.key.toLocaleLowerCase()
      const order = [...options.slice(active + 1), ...options.slice(0, active + 1)]
      const match = order.find(option => option.label.toLocaleLowerCase().startsWith(letter))
      if (match) setActive(options.indexOf(match))
    }
  }

  return <>
    <button ref={button} type="button" role="combobox" className={`dropdown${prefix ? ' has-prefix' : ''} ${className}`} aria-label={label} aria-haspopup="listbox" aria-expanded={open} aria-controls={open ? `${id}-list` : undefined} disabled={disabled}
      onClick={() => (open ? close() : show())} onKeyDown={onButtonKey}>
      {icon}{prefix && <span className="dropdown-prefix">{prefix}</span>}
      <span className="dropdown-value">{selected?.icon}<span className="value-text">{selected?.label}</span></span>
      <ChevronDown size={15} className="dropdown-chevron" aria-hidden="true" />
    </button>
    <Floating anchor={button} open={open} onClose={close} className="dropdown-menu">
      <ul ref={list} id={`${id}-list`} role="listbox" aria-label={label} tabIndex={-1} aria-activedescendant={`${id}-${active}`} onKeyDown={onListKey}>
        {options.map((option, index) => <li key={option.value} id={`${id}-${index}`} role="option" aria-selected={option.value === value} data-active={index === active}
          onMouseEnter={() => setActive(index)} onMouseDown={event => event.preventDefault()} onClick={() => pick(index)}>
          {option.icon}<span className="option-label">{option.label}{option.hint && <small>{option.hint}</small>}</span>{option.value === value && <Check size={15} className="option-check" aria-hidden="true" />}
        </li>)}
      </ul>
    </Floating>
  </>
}

export function LanguageSelect({ lang, setLang }: { lang: Lang; setLang: (lang: Lang) => void }) {
  const { t } = useI18n()
  return <Dropdown className="compact lang" label={t('topbar.language')} value={lang} onChange={setLang}
    options={languages.map(item => ({ value: item.code, label: item.label, icon: <b className="lang-code" aria-hidden="true">{item.code.toUpperCase()}</b> }))} />
}

/** App-styled date field; the value is an ISO day (YYYY-MM-DD). */
export function DatePicker({ label, value, onChange, id }: { label: string; value: string; onChange: (value: string) => void; id?: string }) {
  const { t, date, monthTitle, weekdays } = useI18n()
  const button = useRef<HTMLButtonElement>(null)
  const grid = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  const [cursor, setCursor] = useState(value)
  const month = cursor.slice(0, 7)
  const [year, monthNumber] = month.split('-').map(Number)
  const today = todayISO()
  const close = () => setOpen(false)
  const pick = (day: string) => { onChange(day); setOpen(false); button.current?.focus() }
  const shiftMonth = (delta: number) => {
    const next = new Date(year, monthNumber - 1 + delta, 1)
    const last = new Date(next.getFullYear(), next.getMonth() + 1, 0).getDate()
    setCursor(`${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, '0')}-${String(Math.min(Number(cursor.slice(8)), last)).padStart(2, '0')}`)
  }
  useEffect(() => { if (open) focusNextFrame(() => grid.current?.querySelector<HTMLButtonElement>(`[data-day="${cursor}"]`)) }, [open, cursor])
  const onKey = (event: ReactKeyboardEvent) => {
    const steps: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }
    if (event.key in steps) { event.preventDefault(); setCursor(addDays(cursor, steps[event.key])) }
    else if (event.key === 'PageUp' || event.key === 'PageDown') { event.preventDefault(); shiftMonth(event.key === 'PageUp' ? -1 : 1) }
    else if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); close(); button.current?.focus() }
  }
  return <>
    <button ref={button} id={id} type="button" className="dropdown date-field" aria-label={`${label}: ${date(value)}`} aria-haspopup="dialog" aria-expanded={open}
      onClick={() => { setCursor(value); setOpen(current => !current) }}>
      <CalendarDays size={15} aria-hidden="true" /><span className="dropdown-value">{date(value)}</span><ChevronDown size={15} className="dropdown-chevron" aria-hidden="true" />
    </button>
    <Floating anchor={button} open={open} onClose={close} className="date-menu">
      <div role="dialog" aria-label={label} onKeyDown={onKey}>
        <div className="date-menu-top">
          <button type="button" className="icon-btn" aria-label={t('calendar.prev')} onClick={() => shiftMonth(-1)}><ChevronLeft size={16} /></button>
          <strong aria-live="polite">{monthTitle(year, monthNumber)}</strong>
          <button type="button" className="icon-btn" aria-label={t('calendar.next')} onClick={() => shiftMonth(1)}><ChevronRight size={16} /></button>
        </div>
        <div className="date-grid" aria-hidden="true">{weekdays().map(day => <span key={day}>{day}</span>)}</div>
        <div className="date-grid days" ref={grid}>{monthGrid(month).map(day => <button type="button" key={day} data-day={day} tabIndex={day === cursor ? 0 : -1}
          className={`${day.slice(0, 7) !== month ? 'outside' : ''}${day === value ? ' selected' : ''}${day === today ? ' today' : ''}`}
          aria-label={date(day, 'long')} aria-pressed={day === value} onClick={() => pick(day)}>{Number(day.slice(8))}</button>)}</div>
        <div className="date-menu-foot"><button type="button" className="btn ghost sm" onClick={() => pick(today)}>{t('calendar.today')}</button></div>
      </div>
    </Floating>
  </>
}

/** Colour choice from the app palette, as a radio group of swatches. */
export function ColorPicker({ label, value, onChange, name }: { label: ReactNode; value: string; onChange: (color: string) => void; name: string }) {
  const { t } = useI18n()
  return <fieldset className="field swatches"><legend>{label}</legend>
    {PALETTE.map((color, index) => <label key={color} className="swatch" style={{ background: color }}><input type="radio" name={name} value={color} checked={value === color} onChange={() => onChange(color)} aria-label={t('form.colorOption', { n: index + 1 })} /></label>)}
  </fieldset>
}
