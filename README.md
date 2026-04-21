# Next.js 16.2.4 — multi→single search-param unset does not commit RSC

## Summary

When `router.replace(url, { scroll: false })` changes a **repeated** search-param
from multiple values (`?k=A&k=B`) down to a **single** value (`?k=B`), the server
correctly re-renders with the new `searchParams` — confirmed via the server's
`console.log` output — but the new RSC payload is never committed to the
client React tree. The DOM keeps the stale server-rendered JSX and the client
component keeps its stale props.

`useSearchParams()` on the client *does* reflect the new URL correctly, which
makes the bug even stranger: `useSearchParams` is fresh, but the
server-rendered tree passed to the same component is stale.

Other transitions work fine:

| Transition | Example URL change | Works? |
|---|---|---|
| empty → single | `/` → `?k=A` | ✅ |
| single → multi | `?k=A` → `?k=A&k=B` | ✅ |
| **multi → single** | **`?k=A&k=B` → `?k=B`** | **❌** |
| single → empty | `?k=A` → `/` | (not tested here — likely works) |

## Versions

- Next.js `16.2.4`
- React `19.0.0`
- Node `22.x` / pnpm `10.x`
- macOS 15.3

## Reproduce

```bash
pnpm install
pnpm dev            # starts on :3100
# in another shell:
pnpm exec playwright install chromium
pnpm exec playwright test
```

Both Playwright tests pass — including the one asserting the buggy DOM state —
which demonstrates the bug is deterministic, not a race.

### Manually

1. Load `localhost:3100`.
2. Toggle each of the 2 filters on, incrementing the count by 1 each time.
3. Toggle one of the filters off — the count does **not** decrement as
   expected and the server-rendered values stay stale.

## Observed output after `toggle A on → toggle B on → toggle A off`

```
URL:                         http://localhost:3100/?f.status=B
server-count (DOM):          server-rendered count: 2        ← STALE (should be 1)
client-count (DOM):          client-rendered count: 2        ← STALE (should be 1)
client-values (server prop): ["A","B"]                        ← STALE (should be ["B"])
client-url-values (hook):    ["B"]                            ← FRESH (correct)
```

Server-process stdout for the same test run:

```
[server] f.status = []         count = 0
[server] f.status = ["A"]      count = 1
[server] f.status = ["A","B"]  count = 2
[server] f.status = ["B"]      count = 1   ← server DID render fresh
```

The GET request for `/?f.status=B` fires, the server responds with the correct
tree, the RSC payload is sent — but nothing downstream of the router applies
it to the DOM.

## Workarounds

- Calling both `router.replace(url, { scroll: false })` **and** `router.refresh()`
  commits correctly, but sends two RSC requests per click (one from each call).
- Using `window.history.replaceState` + `router.refresh()` fixes the other
  transitions but the multi→single case still fails.
- Using `router.replace(url)` *without* `scroll: false` has the same bug, so
  it's not about the scroll option.

No known single-fetch workaround at 16.2.4.

## Files

- `app/page.tsx` — server component; logs parsed values, passes count+values to client
- `app/toggles.tsx` — client component with A / B toggle buttons; uses `router.replace`
- `repro.spec.ts` — Playwright test, one passing case and one asserting the buggy DOM
