import 'reflect-metadata'
import { ValidationPipe } from '@nestjs/common'
import { NestFactory } from '@nestjs/core'
import type { NestExpressApplication } from '@nestjs/platform-express'
import cookieParser from 'cookie-parser'
import { AppModule } from './app.module.js'
import { accessLogMiddleware } from './common/logging/access-log.middleware.js'
import { AppLogger } from './common/logging/app-logger.js'
import { requestIdMiddleware } from './common/logging/request-context.js'
import { SETTINGS, type Settings } from './config/settings.js'

const app = await NestFactory.create<NestExpressApplication>(AppModule, { logger: new AppLogger() })
app.disable('x-powered-by')
app.use(requestIdMiddleware, accessLogMiddleware, cookieParser())
app.setGlobalPrefix('api/v1')
app.useGlobalPipes(new ValidationPipe({ transform: true, whitelist: true, forbidNonWhitelisted: true }))
app.enableShutdownHooks()
await app.listen(app.get<Settings>(SETTINGS).port)
