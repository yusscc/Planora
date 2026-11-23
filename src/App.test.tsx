import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import App from './App'

type User = ReturnType<typeof userEvent.setup>
/** Picks an option from one of the app's dropdowns (they replace native selects). */
async function choose(user: User, combobox: string, option: string | RegExp) {
  await user.click(await screen.findByRole('combobox', { name: combobox }))
  await user.click(screen.getByRole('option', { name: option }))
}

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

  it('deletes a task after confirmation', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(await screen.findByRole('button', { name: /^Tasks/ }))
    await user.click(screen.getByText('Research onboarding patterns'))
    await user.click(screen.getByRole('button', { name: 'Delete' }))
    expect(screen.getByRole('alertdialog')).toHaveTextContent('This cannot be undone.')
    await user.click(screen.getByRole('button', { name: 'Yes, delete' }))

    expect(screen.queryByText('Research onboarding patterns')).not.toBeInTheDocument()
  })

  it('keeps the current page in the URL and switches theme', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(await screen.findByRole('button', { name: 'Kanban' }))
    expect(window.location.hash).toBe('#kanban')
    await user.click(screen.getByRole('button', { name: 'Switch to dark theme' }))
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(localStorage.getItem('planora.theme')).toBe('dark')
  })

  it('enforces read-only task details for a viewer session', async () => {
    const user = userEvent.setup()
    render(<App />)

    await choose(user, 'Access', 'Viewer')
    expect(await screen.findByText(/read-only access/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /^Tasks/ }))
    await user.click(screen.getByText('Research onboarding patterns'))

    expect(screen.getByText(/task details are read-only/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Save task' })).not.toBeInTheDocument()
  })

  it('supports keyboard navigation to primary pages', async () => {
    const user = userEvent.setup()
    render(<App />)
    await screen.findByText(/Good (morning|afternoon|evening), Yusif/)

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
    await screen.findByText(/Good (morning|afternoon|evening), Yusif/)

    await user.keyboard('{Control>}k{/Control}')
    const search = screen.getByRole('textbox', { name: 'Global search' })
    expect(search).toHaveFocus()
    await user.type(search, 'billing')
    await user.click(await screen.findByRole('button', { name: /QA billing flow.*Task$/ }))

    expect(await screen.findByText('Task details')).toBeInTheDocument()
  })

  it('keeps the comment count when a task is saved after commenting', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(await screen.findByRole('button', { name: /^Tasks/ }))
    await user.click(screen.getByText('Dark mode palette'))
    const dialog = screen.getByText('Task details').closest('form')!
    await user.type(within(dialog).getByLabelText('Write a comment… use @YA to mention'), 'Looks good')
    await user.click(within(dialog).getByRole('button', { name: 'Post' }))
    await user.click(within(dialog).getByRole('button', { name: 'Save task' }))

    await user.click(screen.getByRole('button', { name: 'Kanban' }))
    const card = screen.getByRole('button', { name: /Dark mode palette/ })
    expect(within(card).getByText('1')).toBeInTheDocument()
  })

  it('switches the whole interface to Azerbaijani and Russian', async () => {
    const user = userEvent.setup()
    render(<App />)
    // Keyboard: open the language dropdown, move down to the option and confirm.
    const language = await screen.findByRole('combobox', { name: 'Language' })
    language.focus()
    await user.keyboard('{ArrowDown}')
    await waitFor(() => expect(screen.getByRole('listbox', { name: 'Language' })).toHaveFocus())
    await user.keyboard('{Home}{Enter}')
    expect(await screen.findByRole('button', { name: /^Tapşırıqlar/ })).toBeInTheDocument()
    expect(screen.getAllByText('Veb platforma').length).toBeGreaterThan(0)
    await choose(user, 'Dil', 'Русский')
    expect(await screen.findByRole('button', { name: /^Задачи/ })).toBeInTheDocument()
    expect(document.documentElement.lang).toBe('ru')
  })

  it('filters tasks by status and priority', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(await screen.findByRole('button', { name: /^Tasks/ }))

    await choose(user, 'Filter by status', 'Completed')
    await choose(user, 'Filter by priority', 'Medium')

    expect(screen.getByText('Navigation accessibility')).toBeInTheDocument()
    expect(screen.queryByText('Q4 stakeholder report')).not.toBeInTheDocument()
  })
  it('signs up from the landing page, edits the account and logs back in', async () => {
    localStorage.removeItem('planora.auth')
    const user = userEvent.setup()
    render(<App />)

    await user.click((await screen.findAllByRole('button', { name: 'Get started' }))[0])
    await user.click(await screen.findByRole('button', { name: 'Create account' }))
    expect(screen.getByText('Enter your name.')).toBeInTheDocument()
    await user.type(screen.getByLabelText('Full name'), 'Test Person')
    await user.type(screen.getByLabelText('Email'), 'person@example.test')
    await user.type(screen.getByLabelText('Password'), 'long-enough-1')
    await user.click(screen.getByRole('button', { name: 'Create account' }))
    expect(await screen.findByRole('heading', { name: /Test/ })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Account: Test Person' }))
    const name = await screen.findByLabelText('Full name')
    await user.clear(name)
    await user.type(name, 'Renamed Person')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))
    expect(await screen.findByText('Changes saved.')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Log out' }))
    await user.click((await screen.findAllByRole('button', { name: 'Log in' }))[0])
    await user.type(await screen.findByLabelText('Email'), 'person@example.test')
    await user.type(screen.getByLabelText('Password'), 'wrong-password')
    await user.click(screen.getByRole('button', { name: 'Log in' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('The email or password is incorrect.')
    await user.clear(screen.getByLabelText('Password'))
    await user.type(screen.getByLabelText('Password'), 'long-enough-1')
    await user.click(screen.getByRole('button', { name: 'Log in' }))
    expect(await screen.findByRole('button', { name: 'Account: Renamed Person' })).toBeInTheDocument()
  })
  it('shows only my tasks with the Mine filter', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(await screen.findByRole('button', { name: /^Tasks/ }))
    await user.click(screen.getByRole('button', { name: 'Mine' }))

    expect(screen.getByText('Finalize launch checklist')).toBeInTheDocument()
    expect(screen.queryByText('QA billing flow')).not.toBeInTheDocument()
  })

  it('adds and ticks checklist items, and sets the due date from the date picker', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(await screen.findByRole('button', { name: /^Tasks/ }))
    await user.click(screen.getByText('Research onboarding patterns'))

    await user.type(screen.getByRole('textbox', { name: 'Add an item' }), 'Collect examples{Enter}')
    await user.type(screen.getByRole('textbox', { name: 'Add an item' }), 'Write summary{Enter}')
    await user.click(screen.getByRole('checkbox', { name: 'Collect examples' }))
    expect(screen.getByText('1 of 2 done')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /^Due date:/ }))
    const picker = screen.getByRole('dialog', { name: 'Due date' })
    await user.click(within(picker).getByRole('button', { name: 'Today' }))
    await user.click(screen.getByRole('button', { name: 'Save task' }))

    const row = screen.getByText('Research onboarding patterns').closest('button')!
    expect(within(row).getByText('1/2')).toBeInTheDocument()
    expect(within(row).getByText('Today')).toBeInTheDocument()
  })
})
