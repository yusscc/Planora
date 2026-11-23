import '@testing-library/jest-dom/vitest'
import { afterEach, beforeEach } from 'vitest'
import { cleanup } from '@testing-library/react'

window.scrollTo = () => {}

// Existing app tests start signed in as the demo user; auth flows clear this themselves.
beforeEach(() => localStorage.setItem('planora.auth', JSON.stringify({ userId: 'usr_yusif', email: 'yusif@planora.az' })))

afterEach(() => {
  cleanup()
  localStorage.clear()
  window.location.hash = ''
  delete document.documentElement.dataset.theme
})
