import { type ArgumentsHost, Catch, HttpException, Logger } from '@nestjs/common'
import { type GqlContextType, GqlExceptionFilter } from '@nestjs/graphql'
import type { Response } from 'express'
import { GraphQLError } from 'graphql'
import { DomainError, type DomainErrorKind } from '../errors/domain.error.js'
import { currentRequestId } from '../logging/request-context.js'

const STATUS: Record<DomainErrorKind, number> = {
  invalid: 422,
  unauthenticated: 401,
  forbidden: 403,
  not_found: 404,
  conflict: 409,
}

interface ErrorBody {
  status: number
  code: string
  message: string
  details?: string[]
}

@Catch()
export class ErrorFilter implements GqlExceptionFilter {
  private readonly logger = new Logger(ErrorFilter.name)

  catch(error: unknown, host: ArgumentsHost) {
    const body = this.describe(error)
    if (body.status >= 500) this.logger.error(error instanceof Error ? error.stack : String(error))

    if (host.getType<GqlContextType>() === 'graphql') {
      return error instanceof GraphQLError
        ? error
        : new GraphQLError(body.message, { extensions: { code: body.code, details: body.details } })
    }

    const response = host.switchToHttp().getResponse<Response>()
    if (response.headersSent) return response.destroy()
    return response.status(body.status).json({ ...body, requestId: currentRequestId() })
  }

  private describe(error: unknown): ErrorBody {
    if (error instanceof DomainError) {
      return { status: STATUS[error.kind], code: error.code, message: error.message }
    }
    if (error instanceof HttpException) {
      const response = error.getResponse()
      const message = typeof response === 'object' && 'message' in response ? response.message : error.message
      const code = error.name
        .replace(/Exception$/, '')
        .replace(/(?<=[a-z])(?=[A-Z])/g, '_')
        .toLowerCase()
      return Array.isArray(message)
        ? {
            status: error.getStatus(),
            code: 'invalid_input',
            message: 'The data sent is not valid.',
            details: message,
          }
        : { status: error.getStatus(), code, message: String(message) }
    }
    return { status: 500, code: 'internal_error', message: 'Something went wrong.' }
  }
}
