// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from './App'
import { MonitorPage } from './components/MonitorPage'
import { shows } from './data/shows'

afterEach(cleanup)

describe('App', () => {
  it('shows the home page and enters the monitor', async () => {
    const user = userEvent.setup()
    render(<App />)
    expect(screen.getByRole('heading', { name: 'Competitor Shows Monitor' })).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'Enter' }))
    expect(screen.getByTestId('show-grid')).toBeTruthy()
    expect(screen.getAllByRole('combobox')).toHaveLength(5)
  })
})

describe('MonitorPage', () => {
  const today = new Date(2026, 11, 30)

  it('lists current month + coming 3 months by default', () => {
    render(<MonitorPage shows={shows} today={today} />)
    const expected = shows.filter((s) => s.startDate >= '2026-12-01' && s.startDate <= '2027-03-31').length
    expect(screen.getByText(`Showing ${expected} shows (Dec 2026 – Mar 2027)`)).toBeTruthy()
    expect(screen.getByTestId('show-grid').children).toHaveLength(expected)
  })

  it('switches between 2 and 3 columns', async () => {
    const user = userEvent.setup()
    render(<MonitorPage shows={shows} today={today} />)
    const grid = screen.getByTestId('show-grid')
    expect(grid.getAttribute('data-columns')).toBe('3')
    await user.selectOptions(screen.getByLabelText('Columns'), '2')
    expect(grid.getAttribute('data-columns')).toBe('2')
    expect(grid.className).toContain('grid--cols-2')
  })

  it('opens the detail modal on card click and closes with Escape, X and backdrop', async () => {
    const user = userEvent.setup()
    render(<MonitorPage shows={shows} today={today} />)
    const card = screen.getAllByRole('button', { name: /^View details for/ })[0]
    await user.click(card)
    expect(screen.getByRole('dialog')).toBeTruthy()
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).toBeNull()

    await user.click(card)
    await user.click(screen.getByRole('button', { name: 'Close' }))
    expect(screen.queryByRole('dialog')).toBeNull()

    await user.click(card)
    await user.click(screen.getByTestId('modal-backdrop'))
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('does not open the modal when clicking an exhibitor list link', async () => {
    const user = userEvent.setup()
    render(<MonitorPage shows={shows} today={today} />)
    const link = screen.getAllByRole('link', { name: /^Available/ })[0]
    expect(link.getAttribute('target')).toBe('_blank')
    expect(link.getAttribute('rel')).toBe('noopener noreferrer')
    link.addEventListener('click', (e) => e.preventDefault())
    await user.click(link)
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('shows Reset Filters only when filters are non-default', async () => {
    const user = userEvent.setup()
    render(<MonitorPage shows={shows} today={today} />)
    expect(screen.queryByRole('button', { name: 'Reset Filters' })).toBeNull()
    await user.selectOptions(screen.getByLabelText('Country'), 'Germany')
    const cards = screen.getByTestId('show-grid').children
    for (const card of Array.from(cards)) {
      expect(within(card as HTMLElement).getByText('Germany')).toBeTruthy()
    }
    await user.click(screen.getByRole('button', { name: 'Reset Filters' }))
    expect(screen.queryByRole('button', { name: 'Reset Filters' })).toBeNull()
  })

  it('filters to the current month when clicking Current Month Shows', async () => {
    const user = userEvent.setup()
    const jan2 = new Date(2027, 0, 2)
    render(<MonitorPage shows={shows} today={jan2} />)
    const btn = screen.getByRole('button', { name: 'Current Month Shows' })
    expect(btn.getAttribute('aria-pressed')).toBe('false')

    await user.click(btn)
    expect(btn.getAttribute('aria-pressed')).toBe('true')
    const expectedJan = shows.filter((s) => s.startDate >= '2027-01-01' && s.startDate <= '2027-01-31').length
    expect(screen.getByText(`Showing ${expectedJan} shows (Jan 2027)`)).toBeTruthy()
    expect(screen.getByTestId('show-grid').children).toHaveLength(expectedJan)

    // Changing the Months dropdown exits current-month-only mode
    await user.selectOptions(screen.getByLabelText('Months'), '2')
    expect(btn.getAttribute('aria-pressed')).toBe('false')
    expect(screen.getByText(/Jan 2027 – Mar 2027/)).toBeTruthy()
  })
})
