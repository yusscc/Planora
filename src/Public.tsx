import { useState, type FormEvent, type ReactNode } from 'react'
import { ArrowRight, BarChart3, CalendarDays, Check, Eye, EyeOff, Languages, Layers3, MessageSquare, ShieldCheck, Sparkles } from 'lucide-react'
import { isEmail } from './auth'
import { useI18n, type Lang } from './i18n'
import type { Theme } from './theme'
import { LanguageSelect, Logo, ThemeToggle } from './ui'

type Shared = { lang: Lang; setLang: (lang: Lang) => void; theme: Theme; setTheme: (theme: Theme) => void; go: (hash: string) => void }

const preview = (lang: Lang) => `${import.meta.env.BASE_URL}preview/${lang}.webp`

function Brand({ go }: { go: (hash: string) => void }) {
  return <button type="button" className="public-brand" onClick={() => go('home')} aria-label="Planora"><span className="logo"><Logo /></span><span className="brand-name">Planora</span></button>
}

const features = [
  { id: 'board', icon: Layers3 },
  { id: 'calendar', icon: CalendarDays },
  { id: 'reports', icon: BarChart3 },
  { id: 'roles', icon: ShieldCheck },
  { id: 'collab', icon: MessageSquare },
  { id: 'languages', icon: Languages },
]

export function Landing({ signedIn, onDemo, ...shared }: Shared & { signedIn: boolean; onDemo: () => void }) {
  const { t } = useI18n()
  const { go, lang } = shared
  const scrollTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })
  const start = () => go(signedIn ? 'dashboard' : 'signup')
  return <div className="public">
    <header className="public-nav">
      <div className="wrap">
        <Brand go={go} />
        <nav className="public-links" aria-label={t('landing.nav.features')}>
          <button type="button" onClick={() => scrollTo('features')}>{t('landing.nav.features')}</button>
          <button type="button" onClick={() => scrollTo('how')}>{t('landing.nav.how')}</button>
        </nav>
        <div className="public-actions">
          <LanguageSelect lang={lang} setLang={shared.setLang} />
          <ThemeToggle theme={shared.theme} setTheme={shared.setTheme} />
          {signedIn
            ? <button type="button" className="btn primary" onClick={() => go('dashboard')}>{t('landing.openApp')}</button>
            : <><button type="button" className="btn ghost hide-sm" onClick={() => go('login')}>{t('landing.login')}</button><button type="button" className="btn primary" onClick={() => go('signup')}>{t('landing.start')}</button></>}
        </div>
      </div>
    </header>

    <main>
      <section className="hero">
        <div className="wrap hero-copy">
          <span className="pill"><Sparkles size={14} />{t('landing.badge')}</span>
          <h1>{t('landing.title1')} <span>{t('landing.title2')}</span></h1>
          <p className="lead">{t('landing.subtitle')}</p>
          <div className="hero-cta">
            <button type="button" className="btn primary lg" onClick={start}>{signedIn ? t('landing.openApp') : t('landing.cta')}<ArrowRight size={17} /></button>
            {!signedIn && <button type="button" className="btn outline lg" onClick={onDemo}>{t('landing.demo')}</button>}
          </div>
          <p className="hero-note">{t('landing.note')}</p>
        </div>
        <div className="wrap">
          <figure className="hero-shot">
            <div className="browser-bar" aria-hidden="true"><i /><i /><i /><span>planora.app</span></div>
            <img src={preview(lang)} alt={t('landing.previewAlt')} width={1600} height={1000} />
          </figure>
        </div>
      </section>

      <section className="wrap stats-band" aria-label="Planora">
        {[['3', 'landing.stat.languages'], ['4', 'landing.stat.stages'], ['3', 'landing.stat.roles'], ['0', 'landing.stat.setup']].map(([value, key]) => <div key={key}><strong>{value}</strong><span>{t(key)}</span></div>)}
      </section>

      <section id="features" className="wrap section">
        <SectionHead eyebrow={t('landing.features.eyebrow')} title={t('landing.features.title')} text={t('landing.features.subtitle')} />
        <div className="feature-grid">
          {features.map(({ id, icon: Icon }) => <article className="feature" key={id}>
            <span className="feature-icon"><Icon size={19} /></span>
            <h3>{t(`landing.f.${id}.title`)}</h3>
            <p>{t(`landing.f.${id}.text`)}</p>
          </article>)}
        </div>
      </section>

      <section id="how" className="section how">
        <div className="wrap">
          <SectionHead eyebrow={t('landing.how.eyebrow')} title={t('landing.how.title')} />
          <ol className="steps">
            {[1, 2, 3].map(step => <li key={step}><span>{step}</span><h3>{t(`landing.step${step}.title`)}</h3><p>{t(`landing.step${step}.text`)}</p></li>)}
          </ol>
        </div>
      </section>

      <section className="wrap section">
        <div className="final-cta">
          <div><h2>{t('landing.final.title')}</h2><p>{t('landing.final.text')}</p></div>
          <div className="hero-cta">
            <button type="button" className="btn invert lg" onClick={start}>{signedIn ? t('landing.openApp') : t('landing.cta')}<ArrowRight size={17} /></button>
            {!signedIn && <button type="button" className="btn ghost-invert lg" onClick={onDemo}>{t('landing.demo')}</button>}
          </div>
        </div>
      </section>
    </main>

    <footer className="wrap public-footer">
      <Brand go={go} />
      <span>© 2026 Planora · {t('landing.footer')}</span>
      <a href="https://github.com/yusscc/Planora" target="_blank" rel="noreferrer">GitHub</a>
    </footer>
  </div>
}

function SectionHead({ eyebrow, title, text }: { eyebrow: string; title: string; text?: string }) {
  return <div className="section-head"><p className="eyebrow">{eyebrow}</p><h2>{title}</h2>{text && <p>{text}</p>}</div>
}

type Errors = Partial<Record<'name' | 'email' | 'password' | 'form', string>>

function Field({ id, label, error, hint, children }: { id: string; label: string; error?: string; hint?: string; children: ReactNode }) {
  return <div className="field">
    <label htmlFor={id}>{label}</label>
    {children}
    {error ? <p className="field-error" id={`${id}-msg`}>{error}</p> : hint && <p className="field-hint" id={`${id}-msg`}>{hint}</p>}
  </div>
}

export function AuthPage({ mode, onLogin, onSignup, onDemo, ...shared }: Shared & {
  mode: 'login' | 'signup'
  onLogin: (email: string, password: string) => Promise<void>
  onSignup: (form: { name: string; email: string; jobTitle: string; password: string }) => Promise<void>
  onDemo: () => Promise<void>
}) {
  const { t } = useI18n()
  const { go } = shared
  const signup = mode === 'signup'
  const [form, setForm] = useState({ name: '', email: '', jobTitle: '', password: '' })
  const [showPassword, setShowPassword] = useState(false)
  const [errors, setErrors] = useState<Errors>({})
  const [busy, setBusy] = useState(false)
  const set = (key: keyof typeof form, value: string) => { setForm(current => ({ ...current, [key]: value })); setErrors(current => ({ ...current, [key]: undefined, form: undefined })) }

  const run = async (action: () => Promise<void>) => {
    setBusy(true)
    try { await action() } catch (error) { setErrors({ form: t(error instanceof Error ? error.message : 'error.account') }) } finally { setBusy(false) }
  }
  const submit = (event: FormEvent) => {
    event.preventDefault()
    const next: Errors = {}
    if (signup && !form.name.trim()) next.name = t('auth.nameRequired')
    if (!isEmail(form.email)) next.email = t('auth.emailInvalid')
    if (signup ? form.password.length < 8 : !form.password) next.password = t('auth.passwordShort')
    setErrors(next)
    if (Object.keys(next).length) return
    run(() => signup ? onSignup(form) : onLogin(form.email, form.password))
  }
  const invalid = (key: keyof Errors) => ({ 'aria-invalid': Boolean(errors[key]), 'aria-describedby': errors[key] || (key === 'password' && signup) ? `${key}-msg` : undefined })

  return <div className="auth">
    <div className="auth-main">
      <header className="auth-top">
        <Brand go={go} />
        <div className="public-actions"><LanguageSelect lang={shared.lang} setLang={shared.setLang} /><ThemeToggle theme={shared.theme} setTheme={shared.setTheme} /></div>
      </header>
      <form className="auth-card" onSubmit={submit} noValidate>
        <h1>{t(`auth.${mode}.title`)}</h1>
        <p className="muted">{t(`auth.${mode}.subtitle`)}</p>
        <button type="button" className="btn outline block" onClick={() => run(onDemo)} disabled={busy}><Sparkles size={15} />{t('auth.demo')}</button>
        <div className="divider"><span>{t('auth.or')}</span></div>
        {signup && <Field id="name" label={t('auth.name')} error={errors.name}><input id="name" autoComplete="name" value={form.name} onChange={event => set('name', event.target.value)} placeholder={t('auth.namePlaceholder')} {...invalid('name')} /></Field>}
        <Field id="email" label={t('auth.email')} error={errors.email}><input id="email" type="email" autoComplete="email" value={form.email} onChange={event => set('email', event.target.value)} placeholder="name@company.az" {...invalid('email')} /></Field>
        {signup && <Field id="jobTitle" label={t('auth.jobTitle')}><input id="jobTitle" autoComplete="organization-title" value={form.jobTitle} onChange={event => set('jobTitle', event.target.value)} placeholder={t('auth.jobTitlePlaceholder')} /></Field>}
        <Field id="password" label={t('auth.password')} error={errors.password} hint={signup ? t('auth.passwordHint') : undefined}>
          <div className="password-input">
            <input id="password" type={showPassword ? 'text' : 'password'} autoComplete={signup ? 'new-password' : 'current-password'} value={form.password} onChange={event => set('password', event.target.value)} {...invalid('password')} />
            <button type="button" className="icon-btn" onClick={() => setShowPassword(value => !value)} aria-label={t(showPassword ? 'auth.hidePassword' : 'auth.showPassword')} aria-pressed={showPassword}>{showPassword ? <EyeOff size={16} /> : <Eye size={16} />}</button>
          </div>
        </Field>
        {errors.form && <p className="form-error" role="alert">{errors.form}</p>}
        <button type="submit" className="btn primary block" disabled={busy}>{busy ? t('auth.working') : t(signup ? 'auth.signupAction' : 'auth.loginAction')}</button>
        <p className="auth-switch">{t(signup ? 'auth.haveAccount' : 'auth.noAccount')} <button type="button" onClick={() => go(signup ? 'login' : 'signup')}>{t(signup ? 'auth.loginAction' : 'auth.signupAction')}</button></p>
      </form>
      <p className="auth-note">{t('auth.localNote')} <button type="button" onClick={() => go('home')}>{t('auth.back')}</button></p>
    </div>
    <aside className="auth-side">
      <div>
        <h2>{t('auth.side.title')}</h2>
        <ul>{['p1', 'p2', 'p3'].map(key => <li key={key}><Check size={16} />{t(`auth.side.${key}`)}</li>)}</ul>
      </div>
      <img src={preview(shared.lang)} alt="" width={1600} height={1000} />
    </aside>
  </div>
}
