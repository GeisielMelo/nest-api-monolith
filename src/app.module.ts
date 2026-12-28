import { BullModule } from '@nestjs/bullmq'
import { Module } from '@nestjs/common'
import { APP_FILTER } from '@nestjs/core'
import { TypeOrmModule } from '@nestjs/typeorm'
import { EventsModule } from './common/events/events.module.js'
import { JOB_OPTIONS } from './common/events/queue.js'
import { ErrorFilter } from './common/http/error.filter.js'
import { SettingsModule } from './config/settings.module.js'
import { SETTINGS, type Settings } from './config/settings.js'
import { databaseOptions } from './database/data-source.js'
import { AuthModule } from './modules/auth/auth.module.js'
import { CreditRequestsModule } from './modules/credit-requests/credit-requests.module.js'
import { HealthModule } from './modules/health/health.module.js'
import { ManagementModule } from './modules/management/management.module.js'
import { NotificationsModule } from './modules/notifications/notifications.module.js'
import { UsersModule } from './modules/users/users.module.js'

@Module({
  imports: [
    SettingsModule,
    TypeOrmModule.forRootAsync({
      inject: [SETTINGS],
      useFactory: ({ database }: Settings) => databaseOptions(database.url),
    }),
    BullModule.forRootAsync({
      inject: [SETTINGS],
      useFactory: ({ redisUrl }: Settings) => ({
        connection: { url: redisUrl },
        defaultJobOptions: JOB_OPTIONS,
      }),
    }),
    EventsModule,
    AuthModule,
    UsersModule,
    CreditRequestsModule,
    NotificationsModule,
    ManagementModule,
    HealthModule,
  ],
  providers: [{ provide: APP_FILTER, useClass: ErrorFilter }],
})
export class AppModule {}
