import { Inject, Injectable } from '@nestjs/common'
import { currentRequestId } from '../../../common/logging/request-context.js'
import { SETTINGS, type Settings } from '../../../config/settings.js'
import type { AnalysisResult, CreditTerms } from '../domain/credit-request.js'

const RESULTS: readonly unknown[] = ['approved', 'denied', 'manual_review'] satisfies AnalysisResult[]

export interface Analysis {
  result: AnalysisResult
  reason: string
}

export abstract class CreditEngine {
  abstract analyse(terms: Omit<CreditTerms, 'customerId'>): Promise<Analysis>
}

@Injectable()
export class HttpCreditEngine extends CreditEngine {
  constructor(@Inject(SETTINGS) private readonly settings: Settings) {
    super()
  }

  async analyse({ amount, installments, monthlyIncome }: Omit<CreditTerms, 'customerId'>) {
    const response = await fetch(new URL('/analyses', this.settings.creditEngineUrl), {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-request-id': currentRequestId() ?? '' },
      body: JSON.stringify({ amount, installments, monthlyIncome }),
      signal: AbortSignal.timeout(5000),
    })
    if (!response.ok) throw new Error(`The credit service answered ${response.status}`)
    const analysis = (await response.json()) as Analysis
    if (!RESULTS.includes(analysis.result)) throw new Error('The credit service sent an unknown result')
    return analysis
  }
}
