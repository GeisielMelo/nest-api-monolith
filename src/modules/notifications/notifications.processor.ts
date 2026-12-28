import { Processor, WorkerHost } from '@nestjs/bullmq'
import type { DomainEvents } from '../../common/events/domain-events.js'
import { type EventJob, runJob } from '../../common/events/queue.js'
import { UsersService } from '../users/domain/users.service.js'
import { decisionEmail, welcomeEmail } from './emails.js'
import { Mailer } from './mailer.js'
import { NOTIFICATIONS_QUEUE } from './notifications.queue.js'

@Processor(NOTIFICATIONS_QUEUE)
export class NotificationsProcessor extends WorkerHost {
  constructor(
    private readonly users: UsersService,
    private readonly mailer: Mailer,
  ) {
    super()
  }

  process(job: EventJob) {
    return runJob(job, async ({ name, payload }) => {
      if (name === 'user.created') await this.mailer.send(welcomeEmail(payload))
      if (name === 'credit-request.decided') await this.sendDecision(payload)
    })
  }

  private async sendDecision({ customerId, approved }: DomainEvents['credit-request.decided']) {
    const contact = await this.users.findContact(customerId)
    if (contact) await this.mailer.send(decisionEmail(contact, approved))
  }
}
