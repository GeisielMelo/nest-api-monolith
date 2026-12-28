import { randomUUID } from 'node:crypto'

const BASE = 'http://localhost:3000/api/v1'

export const PASSWORD = 'correct horse battery'
export const PDF = Buffer.from('%PDF-1.7\nproof of income')

export class Client {
  private readonly cookies = new Map<string, string>()

  async call(method: string, path: string, body?: object | FormData) {
    const isForm = body instanceof FormData
    const response = await fetch(`${BASE}${path}`, {
      method,
      headers: {
        cookie: [...this.cookies].map(([name, value]) => `${name}=${value}`).join('; '),
        ...(body && !isForm && { 'content-type': 'application/json' }),
      },
      body: isForm ? body : body && JSON.stringify(body),
    })
    for (const cookie of response.headers.getSetCookie()) {
      const [pair = ''] = cookie.split(';')
      const at = pair.indexOf('=')
      this.cookies.set(pair.slice(0, at), pair.slice(at + 1))
    }
    const content = Buffer.from(await response.arrayBuffer())
    const isJson = response.headers.get('content-type')?.includes('json')
    return { status: response.status, content, body: isJson ? JSON.parse(content.toString()) : undefined }
  }

  copy() {
    const client = new Client()
    for (const [name, value] of this.cookies) client.cookies.set(name, value)
    return client
  }

  sendDocument(id: string, content: Buffer) {
    const form = new FormData()
    form.append('document', new Blob([new Uint8Array(content)]), 'proof.pdf')
    return this.call('POST', `/credit-requests/${id}/document`, form)
  }

  async graphql(query: string, variables: object = {}) {
    const { body } = await this.call('POST', '/graphql', { query, variables })
    return body
  }
}

export async function newCustomer(name = 'Ana Souza') {
  const client = new Client()
  const email = `${randomUUID()}@example.com`
  const { status, body } = await client.call('POST', '/auth/sign-up', { name, email, password: PASSWORD })
  if (status !== 201) throw new Error(`Sign-up answered ${status}: ${JSON.stringify(body)}`)
  return { client, email, id: body.id as string }
}

export async function signInAsAnalyst() {
  const client = new Client()
  const { status } = await client.call('POST', '/auth/sign-in', {
    email: 'analyst@example.com',
    password: 'local-analyst',
  })
  if (status !== 200) throw new Error(`Analyst sign-in answered ${status}`)
  return client
}
