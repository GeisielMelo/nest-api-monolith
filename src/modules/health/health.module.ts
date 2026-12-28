import { BullModule } from '@nestjs/bullmq'
import { Module } from '@nestjs/common'
import { NOTIFICATIONS_QUEUE } from '../notifications/notifications.queue.js'
import { HealthController } from './health.controller.js'

@Module({
  imports: [BullModule.registerQueue({ name: NOTIFICATIONS_QUEUE })],
  controllers: [HealthController],
})
export class HealthModule {}
