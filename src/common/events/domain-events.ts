import type { RequestSnapshot } from '../../modules/credit-requests/domain/credit-request.js'

export interface DomainEvents {
  'user.created': { userId: string; name: string; email: string; createdAt: string }
  'user.updated': { userId: string; name: string }
  'user.deleted': { userId: string }
  'credit-request.changed': RequestSnapshot
  'credit-request.submitted': { requestId: string }
  'credit-request.decided': { requestId: string; customerId: string; approved: boolean; reason: string }
}

type EventName = keyof DomainEvents

export type DomainEvent<Name extends EventName = EventName> = {
  [Key in Name]: { name: Key; payload: DomainEvents[Key] }
}[Name]

export interface DeliveredEvent<Name extends EventName = EventName> {
  id: string
  event: DomainEvent<Name>
}
