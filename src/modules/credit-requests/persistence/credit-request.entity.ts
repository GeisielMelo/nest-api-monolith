import { Column, Entity, PrimaryColumn } from 'typeorm'
import type { CreditRequestState, Status } from '../domain/credit-request.js'

@Entity('credit_requests')
export class CreditRequestEntity implements CreditRequestState {
  @PrimaryColumn('uuid')
  id: string

  @Column('uuid', { name: 'customer_id' })
  customerId: string

  @Column('integer', { name: 'amount_cents' })
  amount: number

  @Column('integer')
  installments: number

  @Column('integer', { name: 'monthly_income_cents' })
  monthlyIncome: number

  @Column('text')
  status: Status

  @Column('text', { nullable: true })
  reason: string | null

  @Column('text', { name: 'document_key', nullable: true })
  documentKey: string | null

  @Column('text', { name: 'document_type', nullable: true })
  documentType: string | null

  @Column('uuid', { name: 'decided_by', nullable: true })
  decidedBy: string | null

  @Column('integer')
  version: number

  @Column('timestamptz', { name: 'created_at' })
  createdAt: Date

  @Column('timestamptz', { name: 'updated_at' })
  updatedAt: Date
}
