import { InjectQueue } from '@nestjs/bullmq'
import { Controller, Get, Res } from '@nestjs/common'
import { InjectConnection } from '@nestjs/mongoose'
import type { Queue } from 'bullmq'
import type { Response } from 'express'
import type { Connection } from 'mongoose'
import { DataSource } from 'typeorm'
import { Public } from '../../common/http/access.js'
import { NOTIFICATIONS_QUEUE } from '../notifications/notifications.queue.js'

const TIMEOUT = 2000

async function isUp(check: () => Promise<unknown>): Promise<boolean> {
  const expired = new Promise<never>((_, reject) => setTimeout(reject, TIMEOUT).unref())
  return Promise.race([check(), expired]).then(
    () => true,
    () => false,
  )
}

@Public()
@Controller('health')
export class HealthController {
  constructor(
    private readonly dataSource: DataSource,
    @InjectConnection() private readonly mongo: Connection,
    @InjectQueue(NOTIFICATIONS_QUEUE) private readonly queue: Queue,
  ) {}

  @Get()
  async check(@Res({ passthrough: true }) response: Response) {
    const [postgres, mongo, redis] = await Promise.all([
      isUp(() => this.dataSource.query('SELECT 1')),
      isUp(async () => this.mongo.db?.admin().ping()),
      isUp(() => this.queue.getJobCounts('waiting')),
    ])
    const healthy = postgres && mongo && redis
    if (!healthy) response.status(503)
    return { healthy, postgres, mongo, redis }
  }
}
