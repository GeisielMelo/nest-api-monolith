import { Body, Controller, HttpCode, Logger, Post } from '@nestjs/common'
import { IsInt, Min } from 'class-validator'
import { type AnalysisInput, analyseCredit } from './credit-rules.js'

export class AnalysisDto implements AnalysisInput {
  @IsInt()
  @Min(1)
  amount: number

  @IsInt()
  @Min(1)
  installments: number

  @IsInt()
  @Min(1)
  monthlyIncome: number
}

@Controller('analyses')
export class CreditEngineController {
  private readonly logger = new Logger(CreditEngineController.name)

  @Post()
  @HttpCode(200)
  analyse(@Body() input: AnalysisDto) {
    const analysis = analyseCredit(input)
    this.logger.log(
      `${analysis.result}: installment takes ${Math.round(analysis.incomeShare * 100)}% of the income`,
    )
    return analysis
  }
}
