import { describe, expect, it } from 'vitest'
import { apiPath, cleanLines, contactsFor, findContact, linesMatch, reachedThrough, splitLines } from './contacts'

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

describe('API lines', () => {
  const curl = `curl --location 'https://sit-gw.example.com/orders-api-sit/api/v1/order/quote/request?orderNo=A1&calDate=2026-12-15' \\
--header 'client-id: fake-id-123' \\
--header 'client-secret: fake-secret-456'`

  it('keeps only the endpoint of a pasted cURL, never headers or query', () => {
    const out = cleanLines(`eKYC\n${curl}`)
    expect(out).toBe('eKYC\nhttps://sit-gw.example.com/orders-api-sit/api/v1/order/quote/request')
    expect(out).not.toMatch(/client|fake-secret-456|orderNo/)
  })

  it('compares API paths across environments', () => {
    expect(apiPath('https://uat-x.com/orders-api-uat/api/v1/order/quote?x=1')).toBe('/orders-api/api/v1/order/quote')
    expect(apiPath('api/v1/policy')).toBe('/api/v1/policy')
    expect(apiPath('quote')).toBeNull()
  })

  it('finds a contact by any part of the API, in any env', () => {
    expect(linesMatch(curl, 'quote')).toBe(true)
    expect(linesMatch(curl, '/api/v1/order/quote')).toBe(true)
    expect(linesMatch(curl, 'https://uat-gw.example.com/orders-api-uat/api/v1/order/quote/request?orderNo=B2')).toBe(true)
    expect(linesMatch(curl, 'client-secret')).toBe(false)
    expect(linesMatch(curl, '/api/v1/invoice')).toBe(false)
  })

  it('links a cURL item to the contact looking after its API', () => {
    const items: { id: string; type: string; title: string; collection: string; values: Record<string, string> }[] = [
      { id: 'c', type: 'contact', title: 'Sut', collection: '', values: { lines: 'https://h/app-sit/api/v1/order' } },
      { id: 'r', type: 'curl', title: 'calc', collection: '', values: { curl: "curl 'https://h2/app-uat/api/v1/order/quote/calculate'" } },
    ]
    expect(contactsFor(items, items[1]).map((i) => i.id)).toEqual(['c'])
  })
})
