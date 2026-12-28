import { InjectQueue } from '@nestjs/bullmq'
import { Injectable } from '@nestjs/common'
import { OnEvent } from '@nestjs/event-emitter'
import type { Queue } from 'bullmq'
import type { DeliveredEvent } from '../../common/events/domain-events.js'
import { enqueue } from '../../common/events/queue.js'

export const NOTIFICATIONS_QUEUE = 'notifications'

@Injectable()
export class NotificationsQueue {
  constructor(@InjectQueue(NOTIFICATIONS_QUEUE) private readonly queue: Queue) {}

  @OnEvent('user.created', { suppressErrors: false })
  async welcome({ id, payload }: DeliveredEvent<'user.created'>) {
    await enqueue(this.queue, 'welcome', id, payload)
  }

  @OnEvent('credit-request.decided', { suppressErrors: false })
  async decision({ id, payload }: DeliveredEvent<'credit-request.decided'>) {
    await enqueue(this.queue, 'decision', id, payload)
  }
}
