/** Contacts ("ผู้ติดต่อ"): who is in which team, which lines they look after, and who to go through. */

interface Item {
  id: string
  type: string
  title: string
  collection: string
  values: Record<string, string>
}

/** "eKYC\nSuperApp, Payment" → ['eKYC', 'SuperApp', 'Payment'] */
export function splitLines(s: string | undefined): string[] {
  const out: string[] = []
  for (const part of (s ?? '').split(/[\n,，、]/)) {
    const v = part.trim()
    if (v && !out.some((o) => o.toLowerCase() === v.toLowerCase())) out.push(v)
  }
  return out
}

const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/^(คุณ|พี่|น้อง|k\.|khun)\s*/i, '')
    .replace(/\s+/g, ' ')
    .trim()

/** The contact a "ติดต่อผ่าน" text points to, matched by name (ignores คุณ/พี่ and case). */
export function findContact<T extends Item>(items: T[], name: string | undefined, selfId?: string): T | undefined {
  const n = norm(name ?? '')
  if (!n) return undefined
  const contacts = items.filter((i) => i.type === 'contact' && i.id !== selfId)
  return contacts.find((c) => norm(c.title) === n) ?? contacts.find((c) => n.length >= 3 && norm(c.title).length >= 3 && (n.includes(norm(c.title)) || norm(c.title).includes(n)))
}

const URL_IN = /https?:\/\/[^\s'"\\]+/i
const ENV_PART = /[-_.](?:sit|uat|dev|prod|preprod|pre-prod|nonprod|non-prod|test|stg|staging)(?=$|[-_.])/g

/**
 * "ดูแลเส้น" pasted as a whole cURL: keep only the endpoint (host + path) of each request and drop
 * headers, bodies and query strings, so client ids and secrets never end up in a contact.
 */
export function cleanLines(text: string | undefined): string {
  const joined = (text ?? '').replace(/\\\r?\n/g, ' ')
  const out: string[] = []
  for (const raw of joined.split(/\r?\n/)) {
    const line = raw.trim()
    const url = line.match(URL_IN)?.[0]
    if (url) out.push(url.replace(/[?#].*$/, '').replace(/\/+$/, ''))
    else if (/^curl\b/i.test(line) || /^-{1,2}[a-z]/i.test(line)) continue
    else out.push(raw)
  }
  return out.join('\n').trim()
}

/** The API path a text names, without host, query, sit/uat suffixes or case: comparable across envs. */
export function apiPath(text: string): string | null {
  const t = text.trim()
  let path: string | undefined
  const url = t.match(URL_IN)?.[0]
  if (url) {
    try {
      path = new URL(url).pathname
    } catch {
      return null
    }
  } else if (t.includes('/') && !/\s/.test(t)) path = '/' + t.replace(/^\/+/, '')
  if (!path) return null
  const p = path
    .replace(/[?#].*$/, '')
    .toLowerCase()
    .split('/')
    .filter(Boolean)
    .map((seg) => seg.replace(ENV_PART, ''))
    .join('/')
  return p.length >= 3 ? '/' + p : null
}

/** Does a contact's ดูแลเส้น match a search? Plain text, or an API path/URL in any env. */
export function linesMatch(lines: string | undefined, query: string): boolean {
  const q = query.trim().toLowerCase()
  if (!q) return false
  const list = splitLines(cleanLines(lines))
  if (list.some((l) => l.toLowerCase().includes(q))) return true
  const qp = apiPath(q)
  if (!qp) return false
  return list.some((l) => {
    const lp = apiPath(l)
    return !!lp && (lp.includes(qp) || qp.startsWith(lp))
  })
}

/** Contacts that say "ติดต่อผ่าน" this contact. */
export function reachedThrough<T extends Item>(items: T[], contact: Item): T[] {
  return items.filter((i) => i.type === 'contact' && i.id !== contact.id && findContact(items, i.values.via, i.id)?.id === contact.id)
}

/** Contacts whose ดูแลเส้น names this item's หมวด, or a word in its title. */
export function contactsFor<T extends Item>(items: T[], item: Item): T[] {
  if (item.type === 'contact') return []
  const coll = item.collection.toLowerCase()
  const title = item.title.toLowerCase()
  // the API this item calls (cURL or endpoint URL)
  const ip = [item.values.curl, item.values.url].map((v) => (v ? apiPath(v) : null)).find(Boolean)
  return items.filter(
    (c) =>
      c.type === 'contact' &&
      splitLines(cleanLines(c.values.lines)).some((l) => {
        const line = l.toLowerCase()
        if ((coll && line === coll) || (line.length >= 3 && !line.includes('/') && title.includes(line))) return true
        const lp = ip ? apiPath(l) : null
        return !!lp && ip!.startsWith(lp)
      }),
  )
}
