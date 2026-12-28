import { describe, expect, it } from 'vitest'
import { CreditRequest } from './credit-request.js'

const terms = { customerId: 'customer', amount: 2_000_00, installments: 10, monthlyIncome: 3_000_00 }

const eventNames = (request: CreditRequest) => request.pullEvents().map(({ name }) => name)

describe('CreditRequest', () => {
  it('goes straight to analysis up to 10,000', () => {
    const request = CreditRequest.open({ ...terms, amount: 10_000_00 })
    expect(request.data.status).toBe('in_analysis')
    expect(eventNames(request)).toEqual(['credit-request.changed', 'credit-request.submitted'])
  })

  it('waits for the document above 10,000', () => {
    const request = CreditRequest.open({ ...terms, amount: 10_000_01 })
    expect(request.data.status).toBe('waiting_document')
    expect(eventNames(request)).toEqual(['credit-request.changed'])

    request.attachDocument('key.pdf', 'application/pdf')
    expect(request.data).toMatchObject({ status: 'in_analysis', documentKey: 'key.pdf' })
    expect(eventNames(request)).toContain('credit-request.submitted')
  })

  it('announces the decision once', () => {
    const request = CreditRequest.open(terms)
    request.applyAnalysis('approved', 'installment_within_limit')
    expect(eventNames(request)).toContain('credit-request.decided')
    expect(() => request.applyAnalysis('denied', 'other')).toThrow('approved')
    expect(eventNames(request)).toEqual([])
  })

  it('lets an analyst decide only what is in review', () => {
    const request = CreditRequest.open(terms)
    expect(() => request.review(true, 'Looks fine', 'analyst')).toThrow('in_analysis')

    request.applyAnalysis('manual_review', 'installment_near_limit')
    request.review(false, 'Income not proven', 'analyst')
    expect(request.data).toMatchObject({
      status: 'denied',
      reason: 'Income not proven',
      decidedBy: 'analyst',
    })
  })

  it('is cancelled only while it waits for the document', () => {
    const waiting = CreditRequest.open({ ...terms, amount: 20_000_00 })
    waiting.cancel()
    expect(waiting.data.status).toBe('cancelled')
    expect(() => CreditRequest.open(terms).cancel()).toThrow('in_analysis')
  })
})
