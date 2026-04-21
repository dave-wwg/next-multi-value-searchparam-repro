import { Toggles } from './toggles'

interface PageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

function parseStatus(raw: string | string[] | undefined): string[] {
  if (raw === undefined) return []
  return Array.isArray(raw) ? raw : [raw]
}

export default async function Page({ searchParams }: PageProps) {
  const raw = await searchParams
  const status = parseStatus(raw['f.status'])

  console.log('[server] f.status =', JSON.stringify(status), 'count =', status.length)

  return (
    <main style={{ fontFamily: 'sans-serif', padding: 24 }}>
      <h1>Multi-value searchParams repro</h1>

      <p data-testid="server-count">
        server-rendered count: <strong>{status.length}</strong>
      </p>
      <p data-testid="server-values">
        server-rendered values: <strong>{JSON.stringify(status)}</strong>
      </p>

      <Toggles serverCount={status.length} serverValues={status} />
    </main>
  )
}
