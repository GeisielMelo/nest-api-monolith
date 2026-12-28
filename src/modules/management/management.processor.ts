import { Processor, WorkerHost } from '@nestjs/bullmq'
import type { Job } from 'bullmq'
import type { DomainEvent } from '../../common/events/domain-events.js'
import { type JobData, runJob } from '../../common/events/queue.js'
import { MANAGEMENT_QUEUE } from './management.queue.js'
import { ManagementService } from './management.service.js'

@Processor(MANAGEMENT_QUEUE)
export class ManagementProcessor extends WorkerHost {
  constructor(private readonly management: ManagementService) {
    super()
  }

  async process(job: Job<JobData<DomainEvent['payload']>>) {
    await runJob(job, (payload) => this.apply({ name: job.name, payload } as DomainEvent))
  }

  private async apply(event: DomainEvent) {
    switch (event.name) {
      case 'user.created':
        return this.management.addCustomer(event.payload)
      case 'user.updated':
        return this.management.renameCustomer(event.payload)
      case 'user.deleted':
        return this.management.removeCustomer(event.payload)
      case 'credit-request.changed':
        return this.management.saveRequest(event.payload)
    }
  }
}
