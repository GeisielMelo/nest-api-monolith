import { ConsoleLogger, type LogLevel } from '@nestjs/common'
import { currentRequestId } from './request-context.js'

export class AppLogger extends ConsoleLogger {
  protected override formatMessage(
    level: LogLevel,
    message: unknown,
    pidMessage: string,
    formattedLogLevel: string,
    contextMessage: string,
    timestampDiff: string,
  ) {
    const requestId = currentRequestId()
    const context = requestId ? `${contextMessage}[${requestId}] ` : contextMessage
    return super.formatMessage(level, message, pidMessage, formattedLogLevel, context, timestampDiff)
  }
}
