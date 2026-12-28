import { InjectQueue } from '@nestjs/bullmq'
import { Injectable } from '@nestjs/common'
import { OnEvent } from '@nestjs/event-emitter'
import type { Queue } from 'bullmq'
import type { DeliveredEvent } from '../../common/events/domain-events.js'
import { enqueue, type EventJobData } from '../../common/events/queue.js'

export const NOTIFICATIONS_QUEUE = 'notifications'

@Injectable()
export class NotificationsQueue {
  constructor(@InjectQueue(NOTIFICATIONS_QUEUE) private readonly queue: Queue<EventJobData>) {}

  @OnEvent('user.created', { suppressErrors: false })
  @OnEvent('credit-request.decided', { suppressErrors: false })
  async add(event: DeliveredEvent) {
    await enqueue(this.queue, event)
  }
}
