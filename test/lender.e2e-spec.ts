import { beforeAll, describe, expect, it, vi } from 'vitest'
import { Client, newCustomer, PASSWORD, PDF, signInAsAnalyst } from './client.js'

const small = { amount: 2000, installments: 10, monthlyIncome: 3000 }
const large = { amount: 20_000, installments: 20, monthlyIncome: 10_000 }

const SEARCH = `query ($customerId: ID, $status: RequestStatus) {
  creditRequests(customerId: $customerId, status: $status) {
    total
    items { id status amount hasDocument customer { name email } }
  }
}`

function untilStatus(client: Client, id: string, status: string) {
  return vi.waitFor(
    async () => {
      const { body } = await client.call('GET', `/credit-requests/${id}`)
      expect(body.status).toBe(status)
      return body
    },
    { timeout: 15_000, interval: 200 },
  )
}

describe('lender', () => {
  let analyst: Client

  beforeAll(async () => {
    analyst = await signInAsAnalyst()
  })

  it('approves a small request without help', async () => {
    const { client } = await newCustomer()
    const { status, body } = await client.call('POST', '/credit-requests', small)
    expect(status).toBe(201)
    expect(body).toMatchObject({ ...small, status: 'in_analysis' })
    await untilStatus(client, body.id, 'approved')
    expect((await client.call('POST', '/credit-requests', { ...small, amount: 9000 })).status).toBe(201)
  })

  it('takes a large request through document, analyst and decision', async () => {
    const { client, id: customerId, email } = await newCustomer('Bruno Lima')
    const { body: request } = await client.call('POST', '/credit-requests', large)
    expect(request.status).toBe('waiting_document')

    expect((await client.sendDocument(request.id, Buffer.from('not a document'))).status).toBe(422)
    expect((await client.sendDocument(request.id, Buffer.alloc(5 * 1024 * 1024 + 1))).status).toBe(413)
    expect((await client.sendDocument(request.id, PDF)).body).toMatchObject({ hasDocument: true })
    await untilStatus(client, request.id, 'manual_review')

    await vi.waitFor(
      async () => {
        const { data } = await analyst.graphql(SEARCH, { customerId, status: 'manual_review' })
        expect(data.creditRequests).toEqual({
          total: 1,
          items: [
            {
              id: request.id,
              status: 'manual_review',
              amount: 20_000,
              hasDocument: true,
              customer: { name: 'Bruno Lima', email },
            },
          ],
        })
      },
      { timeout: 10_000, interval: 200 },
    )

    const document = await analyst.call('GET', `/credit-requests/${request.id}/document`)
    expect(document.content).toEqual(PDF)

    const decision = { approved: true, reason: 'The document matches the income' }
    const path = `/credit-requests/${request.id}/decision`
    expect((await client.call('POST', path, decision)).status).toBe(403)
    const answers = await Promise.all([
      analyst.call('POST', path, decision),
      analyst.call('POST', path, { ...decision, approved: false }),
    ])
    expect(answers.map(({ status }) => status).sort()).toEqual([200, 409])
  })

  it('keeps one open request per customer, even with requests at the same time', async () => {
    const { client } = await newCustomer()
    const answers = await Promise.all(
      Array.from({ length: 5 }, () => client.call('POST', '/credit-requests', large)),
    )
    expect(answers.map(({ status }) => status).sort()).toEqual([201, 409, 409, 409, 409])

    const { body } = await client.call('GET', '/credit-requests')
    expect(body.total).toBe(1)
    expect((await client.call('DELETE', `/credit-requests/${body.items[0].id}`)).status).toBe(204)
    expect((await client.call('POST', '/credit-requests', large)).status).toBe(201)
  })

  it('hides everything from other people', async () => {
    const owner = await newCustomer()
    const { client: other } = await newCustomer()
    const { body: request } = await owner.client.call('POST', '/credit-requests', large)
    await owner.client.sendDocument(request.id, PDF)

    const path = `/credit-requests/${request.id}`
    expect((await other.call('GET', path)).status).toBe(404)
    expect((await other.call('DELETE', path)).status).toBe(404)
    expect((await other.call('GET', `${path}/document`)).status).toBe(404)
    expect((await other.sendDocument(request.id, PDF)).status).toBe(404)
    expect((await other.graphql(SEARCH)).errors[0].extensions.code).toBe('not_allowed')
    expect((await new Client().call('GET', path)).status).toBe(401)
    expect((await new Client().graphql(SEARCH)).errors[0].extensions.code).toBe('not_signed_in')
  })

  it('refuses values outside the limits', async () => {
    const { client } = await newCustomer()
    for (const change of [
      { amount: 499 },
      { amount: 50_001 },
      { installments: 2 },
      { monthlyIncome: 0 },
      { status: 'approved' },
    ]) {
      expect((await client.call('POST', '/credit-requests', { ...small, ...change })).status).toBe(400)
    }
  })

  it('renews the session once per token and ends it when a token is reused', async () => {
    const { client } = await newCustomer()
    const stolen = client.copy()
    expect((await client.call('POST', '/auth/refresh')).status).toBe(204)
    expect((await client.call('GET', '/users/me')).status).toBe(200)
    expect((await stolen.call('POST', '/auth/refresh')).status).toBe(401)
    expect((await client.call('GET', '/users/me')).status).toBe(401)
  })

  it('signs in, changes the password and signs out', async () => {
    const { client, email } = await newCustomer()
    const password = 'another long password'
    expect((await client.call('PATCH', '/users/me', { password })).status).toBe(422)
    expect((await client.call('PATCH', '/users/me', { password, currentPassword: PASSWORD })).status).toBe(
      200,
    )
    expect((await new Client().call('POST', '/auth/sign-in', { email, password: PASSWORD })).status).toBe(401)
    expect(
      (await client.call('POST', '/auth/sign-in', { email: email.toUpperCase(), password })).status,
    ).toBe(200)

    const signedOut = client.copy()
    expect((await client.call('POST', '/auth/sign-out')).status).toBe(204)
    expect((await signedOut.call('GET', '/users/me')).status).toBe(401)
  })

  it('does not accept the same e-mail twice', async () => {
    const { email } = await newCustomer()
    const { status, body } = await new Client().call('POST', '/auth/sign-up', {
      name: 'Other',
      email,
      password: PASSWORD,
    })
    expect(status).toBe(409)
    expect(body.code).toBe('email_in_use')
  })

  it('removes everything with the account', async () => {
    const { client, id: customerId } = await newCustomer()
    const { body: request } = await client.call('POST', '/credit-requests', large)
    await client.sendDocument(request.id, PDF)
    await untilStatus(client, request.id, 'manual_review')

    expect((await client.call('DELETE', '/users/me')).status).toBe(204)
    await vi.waitFor(
      async () => {
        expect((await analyst.call('GET', `/credit-requests/${request.id}/document`)).status).toBe(404)
        expect((await analyst.graphql(SEARCH, { customerId })).data.creditRequests.total).toBe(0)
        expect((await client.call('GET', '/users/me')).status).toBe(401)
      },
      { timeout: 15_000, interval: 200 },
    )
  })

  it('reports its health', async () => {
    const { body } = await new Client().call('GET', '/health')
    expect(body).toEqual({ healthy: true, postgres: true, mongo: true, redis: true })
  })
})
