import { typeOf } from './types'
import type { DecryptedItem } from './vault'

/** a pasted secret shorter than this is not looked up in secret fields (too many accidental hits) */
export const SECRET_MIN_LEN = 6

const SECRET_KINDS = new Set(['secret', 'password', 'secretBlock'])

export type Match =
  | { by: 'text' }
  /** matched only through a hidden value; `field` is its label, never the value */
  | { by: 'secret'; field: string }

/**
 * Does the item match the search? Names and non-secret fields match
 * case-insensitively on any part. Hidden values (passwords, keys, secrets,
 * tokens, cURL, .env, secret custom fields) match only a pasted value of at
 * least SECRET_MIN_LEN characters, exactly as typed (case-sensitive), so
 * pasting an API key / client secret finds the item it belongs to.
 */
export function matchItem(i: DecryptedItem, query: string): Match | null {
  const raw = query.trim()
  if (!raw) return { by: 'text' }
  const q = raw.toLowerCase()
  const t = typeOf(i.type)
  const plain = [
    i.title,
    i.collection,
    i.environment,
    ...i.access,
    i.knowledgeUrl,
    i.notes,
    t.label,
    ...t.fields.filter((f) => f.kind === 'text' || f.kind === 'mono' || f.kind === 'url').map((f) => i.values[f.key] ?? ''),
    ...i.fields.map((f) => f.label),
    ...i.fields.filter((f) => !f.secret).map((f) => f.value),
  ]
  if (plain.some((s) => (s ?? '').toLowerCase().includes(q))) return { by: 'text' }

  if (raw.length < SECRET_MIN_LEN) return null
  for (const f of t.fields) {
    if (SECRET_KINDS.has(f.kind) && (i.values[f.key] ?? '').includes(raw)) return { by: 'secret', field: f.label }
  }
  for (const f of i.fields) {
    if (f.secret && f.value.includes(raw)) return { by: 'secret', field: f.label || 'ฟิลด์ลับ' }
  }
  return null
}
