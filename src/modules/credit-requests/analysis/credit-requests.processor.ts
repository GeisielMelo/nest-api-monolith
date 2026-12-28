import { Processor, WorkerHost } from '@nestjs/bullmq'
import { Logger } from '@nestjs/common'
import type { Job } from 'bullmq'
import type { DomainEvents } from '../../../common/events/domain-events.js'
import { isLastAttempt, type JobData, runJob } from '../../../common/events/queue.js'
import { CreditRequestsService } from '../domain/credit-requests.service.js'
import { CreditEngine } from './credit-engine.client.js'
import { CREDIT_REQUESTS_QUEUE } from './credit-requests.queue.js'

type Submitted = DomainEvents['credit-request.submitted']
type Deleted = DomainEvents['user.deleted']

@Processor(CREDIT_REQUESTS_QUEUE, { concurrency: 5 })
export class CreditRequestsProcessor extends WorkerHost {
  private readonly logger = new Logger(CreditRequestsProcessor.name)

  constructor(
    private readonly requests: CreditRequestsService,
    private readonly engine: CreditEngine,
  ) {
    super()
  }

  async process(job: Job<JobData<Submitted | Deleted>>) {
    await runJob(job, async (payload) => {
      if ('requestId' in payload) await this.analyse(payload, isLastAttempt(job))
      else await this.requests.removeAllFrom(payload.userId)
    })
  }

  private async analyse({ requestId }: Submitted, lastAttempt: boolean) {
    const request = await this.requests.findForAnalysis(requestId)
    if (!request) return
    const { result, reason } = await this.engine.analyse(request.data).catch((error: unknown) => {
      if (!lastAttempt) throw error
      this.logger.warn(`Credit service unavailable, request ${requestId} goes to an analyst`)
      return { result: 'manual_review' as const, reason: 'credit_service_unavailable' }
    })
    await this.requests.applyAnalysis(request, result, reason)
    this.logger.log(`Request ${requestId}: ${result} (${reason})`)
  }
}
