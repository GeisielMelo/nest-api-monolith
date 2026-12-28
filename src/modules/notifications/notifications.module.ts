import { BullModule } from '@nestjs/bullmq'
import { Module } from '@nestjs/common'
import { UsersModule } from '../users/users.module.js'
import { ConsoleMailer, Mailer } from './mailer.js'
import { NotificationsProcessor } from './notifications.processor.js'
import { NOTIFICATIONS_QUEUE, NotificationsQueue } from './notifications.queue.js'

@Module({
  imports: [UsersModule, BullModule.registerQueue({ name: NOTIFICATIONS_QUEUE })],
  providers: [NotificationsQueue, NotificationsProcessor, { provide: Mailer, useClass: ConsoleMailer }],
})
export class NotificationsModule {}
