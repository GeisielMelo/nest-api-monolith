import { Processor, WorkerHost } from '@nestjs/bullmq'
import type { Job } from 'bullmq'
import type { DomainEvents } from '../../common/events/domain-events.js'
import { type JobData, runJob } from '../../common/events/queue.js'
import { UsersService } from '../users/domain/users.service.js'
import { decisionEmail, welcomeEmail } from './emails.js'
import { Mailer } from './mailer.js'
import { NOTIFICATIONS_QUEUE } from './notifications.queue.js'

type Created = DomainEvents['user.created']
type Decided = DomainEvents['credit-request.decided']

@Processor(NOTIFICATIONS_QUEUE)
export class NotificationsProcessor extends WorkerHost {
  constructor(
    private readonly users: UsersService,
    private readonly mailer: Mailer,
  ) {
    super()
  }

  async process(job: Job<JobData<Created | Decided>>) {
    await runJob(job, async (payload) => {
      if ('email' in payload) return this.mailer.send(welcomeEmail(payload))
      const contact = await this.users.findContact(payload.customerId)
      if (contact) await this.mailer.send(decisionEmail(contact, payload.approved))
    })
  }
}
