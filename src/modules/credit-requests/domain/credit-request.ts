import { randomUUID } from 'node:crypto'
import { DomainError } from '../../../common/errors/domain.error.js'
import type { DomainEvent } from '../../../common/events/domain-events.js'

export const DOCUMENT_REQUIRED_ABOVE = 10_000_00

export const STATUSES = [
  'waiting_document',
  'in_analysis',
  'manual_review',
  'approved',
  'denied',
  'cancelled',
] as const

export type Status = (typeof STATUSES)[number]

const TRANSITIONS: Record<Status, readonly Status[]> = {
  waiting_document: ['in_analysis', 'cancelled'],
  in_analysis: ['approved', 'denied', 'manual_review'],
  manual_review: ['approved', 'denied'],
  approved: [],
  denied: [],
  cancelled: [],
}

export interface CreditTerms {
  customerId: string
  amount: number
  installments: number
  monthlyIncome: number
}

export interface CreditRequestState extends CreditTerms {
  id: string
  status: Status
  reason: string | null
  documentKey: string | null
  documentType: string | null
  decidedBy: string | null
  version: number
  createdAt: Date
  updatedAt: Date
}

export type RequestSnapshot = CreditTerms & {
  id: string
  status: Status
  reason: string | null
  hasDocument: boolean
  version: number
  createdAt: string
  updatedAt: string
}

export type AnalysisResult = 'approved' | 'denied' | 'manual_review'

export class CreditRequest {
  private readonly events: DomainEvent[] = []

  private constructor(private state: CreditRequestState) {}

  static open(terms: CreditTerms): CreditRequest {
    const now = new Date()
    const request = new CreditRequest({
      ...terms,
      id: randomUUID(),
      status: 'waiting_document',
      reason: null,
      documentKey: null,
      documentType: null,
      decidedBy: null,
      version: 0,
      createdAt: now,
      updatedAt: now,
    })
    if (terms.amount <= DOCUMENT_REQUIRED_ABOVE) request.submit()
    else request.changed()
    return request
  }

  static restore(state: CreditRequestState): CreditRequest {
    return new CreditRequest({ ...state })
  }

  get data(): Readonly<CreditRequestState> {
    return this.state
  }

  attachDocument(key: string, type: string) {
    this.assertCanMoveTo('in_analysis')
    this.state = { ...this.state, documentKey: key, documentType: type }
    this.submit()
  }

  applyAnalysis(result: AnalysisResult, reason: string) {
    if (result === 'manual_review') this.moveTo('manual_review', reason)
    else this.decide(result === 'approved', reason)
  }

  review(approved: boolean, reason: string, analystId: string) {
    if (this.state.status !== 'manual_review') throw this.invalidMove()
    this.state = { ...this.state, decidedBy: analystId }
    this.decide(approved, reason)
  }

  cancel() {
    this.moveTo('cancelled', 'cancelled_by_customer')
  }

  pullEvents(): DomainEvent[] {
    return this.events.splice(0)
  }

  private submit() {
    this.moveTo('in_analysis', null)
    this.events.push({ name: 'credit-request.submitted', payload: { requestId: this.state.id } })
  }

  private decide(approved: boolean, reason: string) {
    this.moveTo(approved ? 'approved' : 'denied', reason)
    const { id: requestId, customerId } = this.state
    this.events.push({
      name: 'credit-request.decided',
      payload: { requestId, customerId, approved, reason },
    })
  }

  private moveTo(status: Status, reason: string | null) {
    this.assertCanMoveTo(status)
    this.state = { ...this.state, status, reason, updatedAt: new Date() }
    this.changed()
  }

  private changed() {
    this.state = { ...this.state, version: this.state.version + 1 }
    this.events.push({ name: 'credit-request.changed', payload: this.snapshot() })
  }

  private assertCanMoveTo(status: Status) {
    if (!TRANSITIONS[this.state.status].includes(status)) throw this.invalidMove()
  }

  private invalidMove() {
    return new DomainError(
      'conflict',
      'invalid_status',
      `This cannot be done while the request is in "${this.state.status}".`,
    )
  }

  private snapshot(): RequestSnapshot {
    const { id, customerId, amount, installments, monthlyIncome, status, reason, version } = this.state
    return {
      id,
      customerId,
      amount,
      installments,
      monthlyIncome,
      status,
      reason,
      version,
      hasDocument: this.state.documentKey !== null,
      createdAt: this.state.createdAt.toISOString(),
      updatedAt: this.state.updatedAt.toISOString(),
    }
  }
}
