import { InjectQueue } from '@nestjs/bullmq'
import { Injectable } from '@nestjs/common'
import { OnEvent } from '@nestjs/event-emitter'
import type { Queue } from 'bullmq'
import type { DeliveredEvent } from '../../../common/events/domain-events.js'
import { enqueue, type EventJobData } from '../../../common/events/queue.js'

export const CREDIT_REQUESTS_QUEUE = 'credit-requests'

@Injectable()
export class CreditRequestsQueue {
  constructor(@InjectQueue(CREDIT_REQUESTS_QUEUE) private readonly queue: Queue<EventJobData>) {}

  @OnEvent('credit-request.submitted', { suppressErrors: false })
  @OnEvent('user.deleted', { suppressErrors: false })
  async add(event: DeliveredEvent) {
    await enqueue(this.queue, event)
  }
}
