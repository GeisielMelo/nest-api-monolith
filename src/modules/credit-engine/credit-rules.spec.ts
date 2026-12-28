import { describe, expect, it } from 'vitest'
import { analyseCredit } from './credit-rules.js'

describe('analyseCredit', () => {
  it.each([
    { amount: 3_600_00, share: '30%', result: 'approved' },
    { amount: 3_600_12, share: 'just above 30%', result: 'manual_review' },
    { amount: 4_800_00, share: '40%', result: 'manual_review' },
    { amount: 4_800_12, share: 'just above 40%', result: 'denied' },
  ])('answers $result when the installment takes $share of the income', ({ amount, result }) => {
    expect(analyseCredit({ amount, installments: 12, monthlyIncome: 1_000_00 }).result).toBe(result)
  })

  it('sends larger amounts to an analyst even when the installment is low', () => {
    const terms = { installments: 48, monthlyIncome: 20_000_00 }
    expect(analyseCredit({ ...terms, amount: 10_000_00 }).result).toBe('approved')
    expect(analyseCredit({ ...terms, amount: 10_000_01 })).toMatchObject({
      result: 'manual_review',
      reason: 'check_document',
    })
  })

  it('denies larger amounts that do not fit the income', () => {
    expect(analyseCredit({ amount: 20_000_00, installments: 10, monthlyIncome: 3_000_00 }).result).toBe(
      'denied',
    )
  })
})
