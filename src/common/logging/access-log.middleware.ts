import { Logger } from '@nestjs/common'
import type { NextFunction, Request, Response } from 'express'
import { currentRequestId, runWithRequestId } from './request-context.js'

const logger = new Logger('Http')

export function accessLogMiddleware(request: Request, response: Response, next: NextFunction) {
  const startedAt = performance.now()
  const requestId = currentRequestId()
  response.on('finish', () => {
    const elapsed = Math.round(performance.now() - startedAt)
    runWithRequestId(requestId, () =>
      logger.log(`${request.method} ${request.path} ${response.statusCode} ${elapsed}ms`),
    )
  })
  next()
}
