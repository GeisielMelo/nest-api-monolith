import { BullModule } from '@nestjs/bullmq'
import { Module } from '@nestjs/common'
import { StorageModule } from '../../common/storage/storage.module.js'
import { CreditEngine, HttpCreditEngine } from './analysis/credit-engine.client.js'
import { CreditRequestsProcessor } from './analysis/credit-requests.processor.js'
import { CREDIT_REQUESTS_QUEUE, CreditRequestsQueue } from './analysis/credit-requests.queue.js'
import { CreditRequestsRepository } from './domain/credit-requests.repository.js'
import { CreditRequestsService } from './domain/credit-requests.service.js'
import { CreditRequestsController } from './http/credit-requests.controller.js'
import { PostgresCreditRequestsRepository } from './persistence/postgres-credit-requests.repository.js'

@Module({
  imports: [StorageModule, BullModule.registerQueue({ name: CREDIT_REQUESTS_QUEUE })],
  controllers: [CreditRequestsController],
  providers: [
    CreditRequestsService,
    CreditRequestsQueue,
    CreditRequestsProcessor,
    { provide: CreditRequestsRepository, useClass: PostgresCreditRequestsRepository },
    { provide: CreditEngine, useClass: HttpCreditEngine },
  ],
})
export class CreditRequestsModule {}
