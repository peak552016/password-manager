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

/** Contacts that say "ติดต่อผ่าน" this contact. */
export function reachedThrough<T extends Item>(items: T[], contact: Item): T[] {
  return items.filter((i) => i.type === 'contact' && i.id !== contact.id && findContact(items, i.values.via, i.id)?.id === contact.id)
}

/** Contacts whose ดูแลเส้น names this item's หมวด, or a word in its title. */
export function contactsFor<T extends Item>(items: T[], item: Item): T[] {
  if (item.type === 'contact') return []
  const coll = item.collection.toLowerCase()
  const title = item.title.toLowerCase()
  return items.filter(
    (c) =>
      c.type === 'contact' &&
      splitLines(c.values.lines).some((l) => {
        const line = l.toLowerCase()
        return (coll && line === coll) || (line.length >= 3 && title.includes(line))
      }),
  )
}
