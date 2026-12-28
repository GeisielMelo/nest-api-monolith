import { IsBoolean, IsInt, IsNumber, IsString, Length, Max, Min } from 'class-validator'
import { Trim } from '../../../common/http/trim.js'
import type { CreditRequest } from '../domain/credit-request.js'
import { fromCents } from '../../../common/money.js'

export class OpenRequestDto {
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(500)
  @Max(50_000)
  amount: number

  @IsInt()
  @Min(3)
  @Max(48)
  installments: number

  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(1)
  @Max(1_000_000)
  monthlyIncome: number
}

export class DecisionDto {
  @IsBoolean()
  approved: boolean

  @Trim()
  @IsString()
  @Length(3, 500)
  reason: string
}

export function presentRequest({ data }: CreditRequest) {
  return {
    id: data.id,
    amount: fromCents(data.amount),
    installments: data.installments,
    monthlyIncome: fromCents(data.monthlyIncome),
    status: data.status,
    reason: data.reason,
    hasDocument: data.documentKey !== null,
    createdAt: data.createdAt,
    updatedAt: data.updatedAt,
  }
}
