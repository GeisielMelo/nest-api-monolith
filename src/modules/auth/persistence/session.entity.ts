import { Column, Entity, PrimaryColumn } from 'typeorm'
import type { Session } from '../domain/sessions.repository.js'

@Entity('sessions')
export class SessionEntity implements Session {
  @PrimaryColumn('uuid')
  id: string

  @Column('uuid', { name: 'user_id' })
  userId: string

  @Column('text', { name: 'refresh_hash' })
  refreshHash: string

  @Column('timestamptz', { name: 'expires_at' })
  expiresAt: Date
}
