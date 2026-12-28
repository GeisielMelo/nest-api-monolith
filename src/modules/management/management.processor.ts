import { Processor, WorkerHost } from '@nestjs/bullmq'
import { type EventJob, runJob } from '../../common/events/queue.js'
import { ManagementProjection } from './management-projection.service.js'
import { MANAGEMENT_QUEUE } from './management.queue.js'

@Processor(MANAGEMENT_QUEUE)
export class ManagementProcessor extends WorkerHost {
  constructor(private readonly projection: ManagementProjection) {
    super()
  }

  process(job: EventJob) {
    return runJob(job, (event) => this.projection.apply(event))
  }
}
