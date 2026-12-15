import { describe, expect, it } from 'vitest'
import { contactsFor, findContact, reachedThrough, splitLines } from './contacts'

const c = (id: string, title: string, values: Record<string, string> = {}) => ({ id, type: 'contact', title, collection: '', values })
const item = (id: string, title: string, collection = '', type = 'database') => ({ id, type, title, collection, values: {} })

describe('contacts', () => {
  it('splits lines on newlines and commas, without duplicates', () => {
    expect(splitLines('eKYC\nSuperApp, Payment\n\nekyc')).toEqual(['eKYC', 'SuperApp', 'Payment'])
    expect(splitLines(undefined)).toEqual([])
  })

  const items = [
    c('a', 'สมชาย ใจดี', { team: 'Core', lines: 'eKYC' }),
    c('b', 'Nok', { via: 'คุณสมชาย ใจดี', lines: 'SuperApp\nPayment' }),
    c('c', 'Vendor X', { via: 'nok' }),
    item('d1', 'ekyc_db - UAT', 'eKYC'),
    item('d2', 'payment-gw SIT'),
    item('d3', 'other'),
  ]

  it('finds the contact named in ติดต่อผ่าน', () => {
    expect(findContact(items, 'คุณสมชาย ใจดี')?.id).toBe('a')
    expect(findContact(items, 'NOK')?.id).toBe('b')
    expect(findContact(items, 'ใครก็ไม่รู้')).toBeUndefined()
    expect(findContact(items, 'Nok', 'b')).toBeUndefined()
  })

  it('lists who is reached through a contact', () => {
    expect(reachedThrough(items, items[0]).map((i) => i.id)).toEqual(['b'])
    expect(reachedThrough(items, items[1]).map((i) => i.id)).toEqual(['c'])
  })

  it('finds contacts looking after an item by หมวด or title', () => {
    expect(contactsFor(items, items[3]).map((i) => i.id)).toEqual(['a'])
    expect(contactsFor(items, items[4]).map((i) => i.id)).toEqual(['b'])
    expect(contactsFor(items, items[5])).toEqual([])
  })
})
