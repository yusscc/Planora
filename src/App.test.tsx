import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import App from './App'

describe('Planora interactions', () => {
  it('edits a task and keeps the change after reopening details', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(await screen.findByRole('button', { name: /^Tasks/ }))
    await user.click(screen.getByText('Research onboarding patterns'))
    const dialog = screen.getByText('Task details').closest('form')!
    const name = within(dialog).getByLabelText('Task name')
    await user.clear(name)
    await user.type(name, 'Research polished onboarding')
    await user.click(within(dialog).getByRole('button', { name: 'Save task' }))

    expect(await screen.findByText('Research polished onboarding')).toBeInTheDocument()
    await user.click(screen.getByText('Research polished onboarding'))
    expect(within(screen.getByText('Task details').closest('form')!).getByLabelText('Task name')).toHaveValue('Research polished onboarding')
  })

  it('enforces read-only task details for a viewer session', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.selectOptions(await screen.findByLabelText('Access'), 'viewer')
    expect(await screen.findByText(/read-only access/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /^Tasks/ }))
    await user.click(screen.getByText('Research onboarding patterns'))

    expect(screen.getByText(/task details are read-only/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Save task' })).not.toBeInTheDocument()
  })

  it('supports keyboard navigation to primary pages', async () => {
    const user = userEvent.setup()
    render(<App />)
    await screen.findByText('Good morning, Leyla')

    await user.tab()
    expect(document.activeElement).toHaveAccessibleName('Dashboard')
    await user.tab()
    expect(document.activeElement).toHaveAccessibleName('Projects')
    await user.keyboard('{Enter}')
    expect(await screen.findByRole('heading', { name: 'Projects' })).toBeInTheDocument()
  })

  it('opens a task from global keyboard search', async () => {
    const user = userEvent.setup()
    render(<App />)
    await screen.findByText('Good morning, Leyla')

    await user.keyboard('{Control>}k{/Control}')
    const search = screen.getByRole('textbox', { name: 'Global search' })
    expect(search).toHaveFocus()
    await user.type(search, 'billing')
    await user.click(await screen.findByRole('button', { name: /QA billing flow/ }))

    expect(await screen.findByText('Task details')).toBeInTheDocument()
  })

  it('filters tasks by status and priority', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(await screen.findByRole('button', { name: /^Tasks/ }))

    await user.selectOptions(screen.getByLabelText('Filter by status'), 'Completed')
    await user.selectOptions(screen.getByLabelText('Filter by priority'), 'Medium')

    expect(screen.getByText('Navigation accessibility')).toBeInTheDocument()
    expect(screen.queryByText('Q4 stakeholder report')).not.toBeInTheDocument()
  })
})
