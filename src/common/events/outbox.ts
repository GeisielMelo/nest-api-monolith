import type { EntityManager } from 'typeorm'
import { currentRequestId } from '../logging/request-context.js'
import type { DomainEvent } from './domain-events.js'
import { OutboxMessage } from './outbox-message.entity.js'

export async function saveToOutbox(manager: EntityManager, events: DomainEvent[]) {
  if (events.length === 0) return
  const requestId = currentRequestId() ?? null
  await manager.insert(
    OutboxMessage,
    events.map(({ name, payload }) => ({ name, payload, requestId })),
  )
}
