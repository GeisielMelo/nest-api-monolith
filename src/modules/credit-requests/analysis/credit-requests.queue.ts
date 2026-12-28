import { InjectQueue } from '@nestjs/bullmq'
import { Injectable } from '@nestjs/common'
import { OnEvent } from '@nestjs/event-emitter'
import type { Queue } from 'bullmq'
import type { DeliveredEvent } from '../../../common/events/domain-events.js'
import { enqueue } from '../../../common/events/queue.js'

export const CREDIT_REQUESTS_QUEUE = 'credit-requests'

@Injectable()
export class CreditRequestsQueue {
  constructor(@InjectQueue(CREDIT_REQUESTS_QUEUE) private readonly queue: Queue) {}

  @OnEvent('credit-request.submitted', { suppressErrors: false })
  async analyse({ id, payload }: DeliveredEvent<'credit-request.submitted'>) {
    await enqueue(this.queue, 'analyse', id, payload)
  }

  @OnEvent('user.deleted', { suppressErrors: false })
  async removeAll({ id, payload }: DeliveredEvent<'user.deleted'>) {
    await enqueue(this.queue, 'remove-all', id, payload)
  }
}
