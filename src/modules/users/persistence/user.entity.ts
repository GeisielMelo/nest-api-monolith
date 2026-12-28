import { Column, Entity, PrimaryColumn } from 'typeorm'
import type { Role, User } from '../domain/user.js'

@Entity('users')
export class UserEntity implements User {
  @PrimaryColumn('uuid')
  id: string

  @Column('text')
  name: string

  @Column('text', { unique: true })
  email: string

  @Column('text', { name: 'password_hash' })
  passwordHash: string

  @Column('text')
  role: Role

  @Column('timestamptz', { name: 'created_at' })
  createdAt: Date
}
