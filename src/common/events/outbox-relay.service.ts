import { Injectable, Logger, type OnApplicationBootstrap, type OnApplicationShutdown } from '@nestjs/common'
import { EventEmitter2 } from '@nestjs/event-emitter'
import { DataSource } from 'typeorm'
import { runWithRequestId } from '../logging/request-context.js'
import { OutboxMessage } from './outbox-message.entity.js'

const IDLE_DELAY = 300
const ERROR_DELAY = 3000
const BATCH_SIZE = 50

@Injectable()
export class OutboxRelay implements OnApplicationBootstrap, OnApplicationShutdown {
  private readonly logger = new Logger(OutboxRelay.name)
  private readonly stopped = new AbortController()
  private loop?: Promise<void>

  constructor(
    private readonly dataSource: DataSource,
    private readonly emitter: EventEmitter2,
  ) {}

  onApplicationBootstrap() {
    this.loop = this.run()
  }

  async onApplicationShutdown() {
    this.stopped.abort()
    await this.loop
  }

  private async run() {
    while (!this.stopped.signal.aborted) {
      try {
        const delivered = await this.deliverBatch()
        if (delivered < BATCH_SIZE) await this.pause(IDLE_DELAY)
      } catch (error) {
        this.logger.error(`Events not delivered, trying again: ${String(error)}`)
        await this.pause(ERROR_DELAY)
      }
    }
  }

  private deliverBatch(): Promise<number> {
    return this.dataSource.transaction(async (manager) => {
      const messages = await manager
        .createQueryBuilder(OutboxMessage, 'message')
        .orderBy('message.id')
        .limit(BATCH_SIZE)
        .setLock('pessimistic_write')
        .setOnLocked('skip_locked')
        .getMany()

      for (const { id, name, payload, requestId } of messages) {
        await runWithRequestId(requestId ?? undefined, () =>
          this.emitter.emitAsync(name, { id, event: { name, payload } }),
        )
      }
      if (messages.length > 0)
        await manager.delete(
          OutboxMessage,
          messages.map(({ id }) => id),
        )
      return messages.length
    })
  }

  private pause(milliseconds: number): Promise<void> {
    if (this.stopped.signal.aborted) return Promise.resolve()
    return new Promise((resolve) => {
      const finish = () => {
        clearTimeout(timer)
        this.stopped.signal.removeEventListener('abort', finish)
        resolve()
      }
      const timer = setTimeout(finish, milliseconds)
      this.stopped.signal.addEventListener('abort', finish)
    })
  }
}
