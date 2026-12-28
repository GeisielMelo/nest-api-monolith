import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm'

@Entity('outbox_messages')
export class OutboxMessage {
  @PrimaryGeneratedColumn('identity', { type: 'bigint', generatedIdentity: 'ALWAYS' })
  id: string

  @Column('text')
  name: string

  @Column('jsonb')
  payload: object

  @Column('text', { name: 'request_id', nullable: true })
  requestId: string | null
}
