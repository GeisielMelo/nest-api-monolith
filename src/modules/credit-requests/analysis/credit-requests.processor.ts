import { Processor, WorkerHost } from '@nestjs/bullmq'
import { Logger } from '@nestjs/common'
import { type EventJob, isLastAttempt, runJob } from '../../../common/events/queue.js'
import { CreditRequestsService } from '../domain/credit-requests.service.js'
import { CreditEngine } from './credit-engine.client.js'
import { CREDIT_REQUESTS_QUEUE } from './credit-requests.queue.js'

@Processor(CREDIT_REQUESTS_QUEUE, { concurrency: 5 })
export class CreditRequestsProcessor extends WorkerHost {
  private readonly logger = new Logger(CreditRequestsProcessor.name)

  constructor(
    private readonly requests: CreditRequestsService,
    private readonly engine: CreditEngine,
  ) {
    super()
  }

  process(job: EventJob) {
    return runJob(job, async ({ name, payload }) => {
      if (name === 'credit-request.submitted') await this.analyse(payload.requestId, isLastAttempt(job))
      if (name === 'user.deleted') await this.requests.removeAllFrom(payload.userId)
    })
  }

  private async analyse(requestId: string, lastAttempt: boolean) {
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
