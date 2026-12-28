import { InjectQueue } from '@nestjs/bullmq'
import { Injectable } from '@nestjs/common'
import { OnEvent } from '@nestjs/event-emitter'
import type { Queue } from 'bullmq'
import type { DeliveredEvent, EventName } from '../../common/events/domain-events.js'
import { enqueue } from '../../common/events/queue.js'

export const MANAGEMENT_QUEUE = 'management'

@Injectable()
export class ManagementQueue {
  constructor(@InjectQueue(MANAGEMENT_QUEUE) private readonly queue: Queue) {}

  @OnEvent('user.created', { suppressErrors: false })
  addCustomer(event: DeliveredEvent<'user.created'>) {
    return this.add('user.created', event)
  }

  @OnEvent('user.updated', { suppressErrors: false })
  renameCustomer(event: DeliveredEvent<'user.updated'>) {
    return this.add('user.updated', event)
  }

  @OnEvent('user.deleted', { suppressErrors: false })
  removeCustomer(event: DeliveredEvent<'user.deleted'>) {
    return this.add('user.deleted', event)
  }

  @OnEvent('credit-request.changed', { suppressErrors: false })
  saveRequest(event: DeliveredEvent<'credit-request.changed'>) {
    return this.add('credit-request.changed', event)
  }

  private add<Name extends EventName>(name: Name, { id, payload }: DeliveredEvent<Name>) {
    return enqueue(this.queue, name, id, payload)
  }
}
