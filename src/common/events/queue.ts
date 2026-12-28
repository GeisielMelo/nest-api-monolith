import type { Job, JobsOptions, Queue } from 'bullmq'
import { currentRequestId, runWithRequestId } from '../logging/request-context.js'
import type { DeliveredEvent, DomainEvent } from './domain-events.js'

export interface EventJobData {
  event: DomainEvent
  requestId?: string
}

export type EventJob = Job<EventJobData>

export const JOB_OPTIONS: JobsOptions = {
  attempts: 3,
  backoff: { type: 'exponential', delay: 1000 },
  removeOnComplete: { age: 3600, count: 1000 },
  removeOnFail: { age: 7 * 24 * 3600 },
}

export async function enqueue(queue: Queue<EventJobData>, { id, event }: DeliveredEvent) {
  await queue.add(event.name, { event, requestId: currentRequestId() }, { jobId: `${event.name}-${id}` })
}

export function runJob({ data }: EventJob, action: (event: DomainEvent) => Promise<void>): Promise<void> {
  return runWithRequestId(data.requestId, () => action(data.event))
}

export function isLastAttempt(job: Job): boolean {
  return job.attemptsMade + 1 >= (job.opts.attempts ?? 1)
}
