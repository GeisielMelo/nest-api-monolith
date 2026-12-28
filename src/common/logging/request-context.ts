import { AsyncLocalStorage } from 'node:async_hooks'
import { randomUUID } from 'node:crypto'
import type { NextFunction, Request, Response } from 'express'

const storage = new AsyncLocalStorage<string>()

export function currentRequestId(): string | undefined {
  return storage.getStore()
}

export function runWithRequestId<T>(requestId: string | undefined, action: () => T): T {
  return storage.run(requestId ?? randomUUID(), action)
}

export function requestIdMiddleware(request: Request, response: Response, next: NextFunction) {
  const received = request.header('x-request-id')
  const requestId = received && /^[\w-]{1,64}$/.test(received) ? received : randomUUID()
  response.setHeader('x-request-id', requestId)
  runWithRequestId(requestId, next)
}
