'use client'

import { useRouter, useSearchParams } from 'next/navigation'
import { useTransition } from 'react'

const FILTER_KEY = 'f.status'

interface TogglesProps {
  serverCount: number
  serverValues: string[]
}

export function Toggles({ serverCount, serverValues }: TogglesProps) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [, startTransition] = useTransition()

  const current = searchParams.getAll(FILTER_KEY)

  console.log(
    '[client] props.count =',
    serverCount,
    'props.values =',
    JSON.stringify(serverValues),
    'url.values =',
    JSON.stringify(current),
  )

  function toggle(value: string) {
    const next = current.includes(value)
      ? current.filter((v) => v !== value)
      : [...current, value]

    const params = new URLSearchParams(searchParams.toString())
    params.delete(FILTER_KEY)
    for (const v of next) params.append(FILTER_KEY, v)

    const qs = params.toString()
    const url = `/${qs ? `?${qs}` : ''}`

    startTransition(() => {
      router.replace(url, { scroll: false })
    })
  }

  return (
    <div style={{ marginTop: 24 }}>
      <button
        type="button"
        data-testid="toggle-A"
        onClick={() => {
          toggle('A')
        }}
        style={{
          marginRight: 8,
          padding: '8px 16px',
          background: current.includes('A') ? '#2563eb' : '#e5e7eb',
          color: current.includes('A') ? 'white' : 'black',
          border: 'none',
          borderRadius: 4,
          cursor: 'pointer',
        }}
      >
        Toggle A {current.includes('A') ? '(on)' : '(off)'}
      </button>
      <button
        type="button"
        data-testid="toggle-B"
        onClick={() => {
          toggle('B')
        }}
        style={{
          padding: '8px 16px',
          background: current.includes('B') ? '#2563eb' : '#e5e7eb',
          color: current.includes('B') ? 'white' : 'black',
          border: 'none',
          borderRadius: 4,
          cursor: 'pointer',
        }}
      >
        Toggle B {current.includes('B') ? '(on)' : '(off)'}
      </button>

      <div style={{ marginTop: 24 }}>
        <p data-testid="client-count">
          client-rendered count (from server prop): <strong>{serverCount}</strong>
        </p>
        <p data-testid="client-values">
          client-rendered values (from server prop): <strong>{JSON.stringify(serverValues)}</strong>
        </p>
        <p data-testid="client-url-values">
          client url values (useSearchParams): <strong>{JSON.stringify(current)}</strong>
        </p>
      </div>
    </div>
  )
}
