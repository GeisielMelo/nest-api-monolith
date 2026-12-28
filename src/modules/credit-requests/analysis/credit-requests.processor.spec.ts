import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { DomainEvent } from '../../../common/events/domain-events.js'
import type { EventJob } from '../../../common/events/queue.js'
import { InMemoryCreditRequestsRepository, InMemoryFileStorage } from '../../../testing/in-memory.js'
import { CreditRequestsService } from '../domain/credit-requests.service.js'
import type { CreditEngine } from './credit-engine.client.js'
import { CreditRequestsProcessor } from './credit-requests.processor.js'

const terms = { customerId: 'customer', amount: 2_000_00, installments: 10, monthlyIncome: 3_000_00 }

function job(event: DomainEvent, attemptsMade = 0) {
  return { data: { event }, attemptsMade, opts: { attempts: 3 } } as EventJob
}

function submitted(requestId: string): DomainEvent {
  return { name: 'credit-request.submitted', payload: { requestId } }
}

describe('CreditRequestsProcessor', () => {
  const analyse = vi.fn<CreditEngine['analyse']>()
  let repository: InMemoryCreditRequestsRepository
  let storage: InMemoryFileStorage
  let service: CreditRequestsService
  let processor: CreditRequestsProcessor

  beforeEach(() => {
    analyse.mockReset()
    repository = new InMemoryCreditRequestsRepository()
    storage = new InMemoryFileStorage()
    service = new CreditRequestsService(repository, storage)
    processor = new CreditRequestsProcessor(service, { analyse })
  })

  it('decides once, even when the job runs twice', async () => {
    analyse.mockResolvedValue({ result: 'approved', reason: 'installment_within_limit' })
    const { data } = await service.open(terms)

    await processor.process(job(submitted(data.id)))
    await processor.process(job(submitted(data.id)))

    expect(analyse).toHaveBeenCalledTimes(1)
    expect(repository.rows.get(data.id)?.status).toBe('approved')
    expect(repository.events.filter(({ name }) => name === 'credit-request.decided')).toHaveLength(1)
  })

  it('tries again while the credit service is down, then calls an analyst', async () => {
    analyse.mockRejectedValue(new Error('connection refused'))
    const { data } = await service.open(terms)

    await expect(processor.process(job(submitted(data.id), 0))).rejects.toThrow('connection refused')
    expect(repository.rows.get(data.id)?.status).toBe('in_analysis')

    await processor.process(job(submitted(data.id), 2))
    expect(repository.rows.get(data.id)).toMatchObject({
      status: 'manual_review',
      reason: 'credit_service_unavailable',
    })
  })

  it('removes the requests and files of a deleted account', async () => {
    const { data } = await service.open({ ...terms, amount: 20_000_00 })
    await service.attachDocument(data.id, terms.customerId, Buffer.from('%PDF-1.7'))
    expect(storage.files.size).toBe(1)

    await processor.process(job({ name: 'user.deleted', payload: { userId: terms.customerId } }))
    expect(repository.rows.size).toBe(0)
    expect(storage.files.size).toBe(0)
  })
})
