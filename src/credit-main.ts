import 'reflect-metadata'
import { ValidationPipe } from '@nestjs/common'
import { NestFactory } from '@nestjs/core'
import { AppLogger } from './common/logging/app-logger.js'
import { requestIdMiddleware } from './common/logging/request-context.js'
import { loadCreditEngineSettings } from './config/settings.js'
import { CreditEngineModule } from './modules/credit-engine/credit-engine.module.js'

const app = await NestFactory.create(CreditEngineModule, { logger: new AppLogger() })
app.use(requestIdMiddleware)
app.useGlobalPipes(new ValidationPipe({ whitelist: true }))
app.enableShutdownHooks()
await app.listen(loadCreditEngineSettings().port)
