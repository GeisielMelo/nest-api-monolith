import type { Job, JobsOptions, Queue } from 'bullmq'
import { currentRequestId, runWithRequestId } from '../logging/request-context.js'

export interface JobData<Payload> {
  payload: Payload
  requestId?: string
}

export const JOB_OPTIONS: JobsOptions = {
  attempts: 3,
  backoff: { type: 'exponential', delay: 1000 },
  removeOnComplete: { age: 3600, count: 1000 },
  removeOnFail: { age: 7 * 24 * 3600 },
}

export async function enqueue(queue: Queue, name: string, eventId: string, payload: object) {
  await queue.add(name, { payload, requestId: currentRequestId() }, { jobId: `${name}-${eventId}` })
}

export function runJob<Payload, Result>(
  job: Job<JobData<Payload>>,
  action: (payload: Payload) => Promise<Result>,
): Promise<Result> {
  return runWithRequestId(job.data.requestId, () => action(job.data.payload))
}

export function isLastAttempt(job: Job): boolean {
  return job.attemptsMade + 1 >= (job.opts.attempts ?? 1)
}
