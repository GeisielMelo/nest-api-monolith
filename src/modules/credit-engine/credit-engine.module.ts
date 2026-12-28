import { Module } from '@nestjs/common'
import { CreditEngineController } from './credit-engine.controller.js'

@Module({ controllers: [CreditEngineController] })
export class CreditEngineModule {}
