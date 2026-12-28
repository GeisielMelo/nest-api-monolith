import { InjectQueue } from '@nestjs/bullmq'
import { Injectable } from '@nestjs/common'
import { OnEvent } from '@nestjs/event-emitter'
import type { Queue } from 'bullmq'
import type { DeliveredEvent } from '../../common/events/domain-events.js'
import { enqueue, type EventJobData } from '../../common/events/queue.js'

export const MANAGEMENT_QUEUE = 'management'

@Injectable()
export class ManagementQueue {
  constructor(@InjectQueue(MANAGEMENT_QUEUE) private readonly queue: Queue<EventJobData>) {}

  @OnEvent('user.created', { suppressErrors: false })
  @OnEvent('user.updated', { suppressErrors: false })
  @OnEvent('user.deleted', { suppressErrors: false })
  @OnEvent('credit-request.changed', { suppressErrors: false })
  async add(event: DeliveredEvent) {
    await enqueue(this.queue, event)
  }
}
