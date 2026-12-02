import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test, vi } from 'vitest'
import App from './App'

async function enterOperands(first: string, second: string) {
  const user = userEvent.setup()
  if (first) await user.type(screen.getByLabelText('First number'), first)
  if (second) await user.type(screen.getByLabelText('Second number'), second)
  return user
}

test('submits the selected operation and decimal operands with Enter', async () => {
  const fetch = vi.fn().mockResolvedValue(Response.json({ result: -6.25 }))
  vi.stubGlobal('fetch', fetch)
  render(<App />)

  const user = await enterOperands('-12.5', '2')
  await user.click(screen.getByRole('radio', { name: 'Divide' }))
  await user.click(screen.getByLabelText('Second number'))
  await user.keyboard('{Enter}')

  expect(await screen.findByText('-6.25')).toBeInTheDocument()
  expect(fetch).toHaveBeenCalledExactlyOnceWith('/api/calculate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{"operation":"divide","operands":[-12.5,2]}',
  })
})

test.each(['', '0x10', '1e999'])('rejects invalid input %j before calling the API', async (input) => {
  const fetch = vi.fn()
  vi.stubGlobal('fetch', fetch)
  render(<App />)

  const user = await enterOperands(input, '2')
  await user.click(screen.getByRole('button', { name: 'Calculate' }))

  const first = screen.getByLabelText('First number')
  expect(first).toHaveFocus()
  expect(first).toHaveAttribute('aria-invalid', 'true')
  expect(first).toHaveAccessibleDescription('Enter a valid number.')
  expect(fetch).not.toHaveBeenCalled()
})

test('shows the backend error and clears a previous result', async () => {
  const fetch = vi.fn()
    .mockResolvedValueOnce(Response.json({ result: 10 }))
    .mockResolvedValueOnce(Response.json({ error: 'Division by zero is undefined.' }, { status: 400 }))
  vi.stubGlobal('fetch', fetch)
  render(<App />)

  const user = await enterOperands('10', '0')
  await user.click(screen.getByRole('button', { name: 'Calculate' }))
  expect(await screen.findByText('10')).toBeInTheDocument()

  await user.click(screen.getByRole('radio', { name: 'Divide' }))
  await user.click(screen.getByRole('button', { name: 'Calculate' }))
  expect(await screen.findByRole('alert')).toHaveTextContent(/division by zero/i)
  expect(screen.queryByText('10', { exact: true })).not.toBeInTheDocument()
})

test('shows a network error and allows retry', async () => {
  const fetch = vi.fn()
    .mockRejectedValueOnce(new TypeError('Failed to fetch'))
    .mockResolvedValueOnce(Response.json({ result: 3 }))
  vi.stubGlobal('fetch', fetch)
  render(<App />)

  const user = await enterOperands('1', '2')
  const button = screen.getByRole('button', { name: 'Calculate' })
  await user.click(button)
  expect(await screen.findByRole('alert')).toHaveTextContent('Could not reach the calculator service.')
  await user.click(button)
  expect(await screen.findByText('3')).toBeInTheDocument()
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()
})

test('shows a fallback when the server returns an unexpected response', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('Service unavailable', { status: 502 })))
  render(<App />)

  const user = await enterOperands('1', '2')
  await user.click(screen.getByRole('button', { name: 'Calculate' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('The calculator service returned an unexpected response.')
})

test('focuses invalid second operand when first operand is valid', async () => {
  const fetch = vi.fn()
  vi.stubGlobal('fetch', fetch)
  render(<App />)

  const user = await enterOperands('12', 'abc')
  await user.click(screen.getByRole('button', { name: 'Calculate' }))

  const second = screen.getByLabelText('Second number')
  expect(second).toHaveFocus()
  expect(second).toHaveAttribute('aria-invalid', 'true')
  expect(second).toHaveAccessibleDescription('Enter a valid number.')
  expect(fetch).not.toHaveBeenCalled()
})

test('supports square root as a unary operation and clears second-field validation', async () => {
  const fetch = vi.fn().mockResolvedValue(Response.json({ result: 3 }))
  vi.stubGlobal('fetch', fetch)
  render(<App />)

  const user = await enterOperands('9', '')
  await user.click(screen.getByRole('button', { name: 'Calculate' }))

  const second = screen.getByLabelText('Second number')
  expect(second).toHaveAttribute('aria-invalid', 'true')

  await user.click(screen.getByRole('radio', { name: 'Square root' }))
  expect(second).toBeDisabled()
  expect(second).not.toHaveAttribute('aria-invalid')

  await user.click(screen.getByRole('button', { name: 'Calculate' }))
  expect(await screen.findByText('3')).toBeInTheDocument()
  expect(screen.getByText('√9')).toBeInTheDocument()
  expect(fetch).toHaveBeenCalledExactlyOnceWith('/api/calculate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{"operation":"sqrt","operands":[9]}',
  })
})

test('submits power and percent operations with formatted expressions', async () => {
  const fetch = vi.fn()
    .mockResolvedValueOnce(Response.json({ result: 8 }))
    .mockResolvedValueOnce(Response.json({ result: 30 }))
  vi.stubGlobal('fetch', fetch)
  render(<App />)

  const user = await enterOperands('2', '3')
  await user.click(screen.getByRole('radio', { name: 'Power' }))
  await user.click(screen.getByRole('button', { name: 'Calculate' }))

  expect(await screen.findByText('8')).toBeInTheDocument()
  expect(screen.getByText('2 ^ 3')).toBeInTheDocument()

  await user.clear(screen.getByLabelText('First number'))
  await user.clear(screen.getByLabelText('Second number'))
  await user.type(screen.getByLabelText('First number'), '15')
  await user.type(screen.getByLabelText('Second number'), '200')
  await user.click(screen.getByRole('radio', { name: 'Percent' }))
  await user.click(screen.getByRole('button', { name: 'Calculate' }))

  expect(await screen.findByText('30')).toBeInTheDocument()
  expect(screen.getByText('15% of 200')).toBeInTheDocument()
  expect(fetch).toHaveBeenNthCalledWith(1, '/api/calculate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{"operation":"power","operands":[2,3]}',
  })
  expect(fetch).toHaveBeenNthCalledWith(2, '/api/calculate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{"operation":"percent","operands":[15,200]}',
  })
})
