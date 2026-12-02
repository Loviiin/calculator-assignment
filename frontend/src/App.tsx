import { useState } from 'react'
import type { FormEvent } from 'react'
import { calculate, type Operands, type Operation } from './calculatorApi'

const operations = [
  { key: 'add', label: 'Add', symbol: '+' },
  { key: 'subtract', label: 'Subtract', symbol: '−' },
  { key: 'multiply', label: 'Multiply', symbol: '×' },
  { key: 'divide', label: 'Divide', symbol: '÷' },
  { key: 'power', label: 'Power', symbol: '^' },
  { key: 'sqrt', label: 'Square root', symbol: '√' },
  { key: 'percent', label: 'Percent', symbol: '%' },
] as const satisfies readonly { key: Operation; label: string; symbol: string }[]

const fields = [
  { name: 'first', label: 'First number', hint: '12.5' },
  { name: 'second', label: 'Second number', hint: '2' },
] as const

type Field = (typeof fields)[number]['name']
type Result = { value: number; expression: string }
const decimal = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/

function parseNumber(input: string): number | null {
  const value = Number(input)
  return decimal.test(input.trim()) && Number.isFinite(value) ? value : null
}

function formatExpression(operation: (typeof operations)[number], operands: Operands): string {
  if (operands.length === 1) return `√${operands[0]}`
  if (operation.key === 'percent') return `${operands[0]}% of ${operands[1]}`
  return [operands[0], operation.symbol, operands[1]].join(' ')
}

export default function App() {
  const [operation, setOperation] = useState<(typeof operations)[number]>(operations[0])
  const [operands, setOperands] = useState({ first: '', second: '' })
  const [invalid, setInvalid] = useState({ first: false, second: false })
  const [pending, setPending] = useState(false)
  const [result, setResult] = useState<Result | null>(null)
  const [error, setError] = useState('')
  const unary = operation.key === 'sqrt'

  function updateOperand(field: Field, value: string) {
    setOperands((current) => ({ ...current, [field]: value }))
    setInvalid((current) => ({ ...current, [field]: false }))
  }

  function selectOperation(option: (typeof operations)[number]) {
    setOperation(option)
    if (option.key === 'sqrt') {
      setInvalid((current) => ({ ...current, second: false }))
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    setResult(null)
    setError('')

    const first = parseNumber(operands.first)
    const second = unary ? 0 : parseNumber(operands.second)
    setInvalid({ first: first === null, second: !unary && second === null })
    if (first === null || second === null) {
      const input = event.currentTarget.elements.namedItem(first === null ? 'first' : 'second')
      if (input instanceof HTMLInputElement) input.focus()
      return
    }

    const requestOperands: Operands = unary ? [first] : [first, second]
    setPending(true)
    try {
      const value = await calculate(operation.key, requestOperands)
      setResult({ value, expression: formatExpression(operation, requestOperands) })
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Calculation failed. Try again.')
    } finally {
      setPending(false)
    }
  }

  return (
    <main className="calculator">
      <header className="page-header">
        <span className="calculator-mark" aria-hidden="true">
          {operations.slice(0, 4).map(({ key, symbol }) => <span key={key}>{symbol}</span>)}
        </span>
        <h1>Calculator</h1>
      </header>

      <div className="workbench">
        <form className="calculator-form" noValidate onSubmit={submit}>
          <div className="operands">
            {fields.map(({ name, label, hint }) => {
              const disabled = unary && name === 'second'
              return (
                <div className="operand" key={name}>
                  <label htmlFor={name}>{label}</label>
                  <input
                    id={name}
                    name={name}
                    type="text"
                    inputMode="decimal"
                    autoComplete="off"
                    placeholder={disabled ? 'Not used' : hint}
                    value={operands[name]}
                    onChange={(event) => updateOperand(name, event.currentTarget.value)}
                    aria-invalid={invalid[name] || undefined}
                    aria-describedby={invalid[name] ? name + '-error' : undefined}
                    disabled={disabled}
                    required={!disabled}
                  />
                  {invalid[name] && <p className="field-error" id={name + '-error'}>Enter a valid number.</p>}
                </div>
              )
            })}
          </div>

          <fieldset className="operation-field">
            <legend>Operation</legend>
            <div className="operations">
              {operations.map((option) => (
                <label className="operation" key={option.key}>
                  <input
                    name="operation"
                    type="radio"
                    value={option.key}
                    checked={operation.key === option.key}
                    onChange={() => selectOperation(option)}
                  />
                  <span className="operation-symbol" aria-hidden="true">{option.symbol}</span>
                  <span>{option.label}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <button className="calculate-button" type="submit" disabled={pending}>
            {pending ? 'Calculating…' : 'Calculate'}
          </button>
        </form>

        <section className="result" aria-labelledby="result-heading">
          <h2 id="result-heading">Result</h2>
          <div className="result-display" role="status">
            <div className="result-value">
              {result ? result.value : <span aria-hidden="true">—</span>}
            </div>
            <p className="result-expression">
              {result?.expression ?? (pending ? 'Calculating…' : error ? '' : 'No calculation yet')}
            </p>
          </div>
          {error && <p className="result-error" role="alert">{error}</p>}
        </section>
      </div>
    </main>
  )
}
