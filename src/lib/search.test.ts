import { describe, expect, it } from 'vitest'
import { matchItem } from './search'
import { EMPTY_ENTRY, type DecryptedItem } from './vault'

const api: DecryptedItem = {
  ...EMPTY_ENTRY,
  id: '1',
  updatedAt: 0,
  type: 'api',
  title: 'eKYC client',
  values: { clientId: 'ekyc-client', clientSecret: 'S3cr3t-AbCdEf-123456' },
  fields: [{ label: 'Webhook key', value: 'whk_9988776655', secret: true }],
}

describe('matchItem', () => {
  it('matches names case-insensitively', () => expect(matchItem(api, 'ekyc')).toEqual({ by: 'text' }))
  it('finds an item by a pasted secret, naming the field only', () =>
    expect(matchItem(api, '  S3cr3t-AbCdEf-123456\n')).toEqual({ by: 'secret', field: 'Client Secret' }))
  it('matches part of a secret', () => expect(matchItem(api, 'AbCdEf-123')).toEqual({ by: 'secret', field: 'Client Secret' }))
  it('secret match is case-sensitive', () => expect(matchItem(api, 's3cr3t-abcdef')).toBeNull())
  it('ignores short queries for secrets', () => expect(matchItem(api, '12345')).toBeNull())
  it('searches secret custom fields', () => expect(matchItem(api, 'whk_9988776655')).toEqual({ by: 'secret', field: 'Webhook key' }))
  it('no match', () => expect(matchItem(api, 'nothing-here')).toBeNull())
})
