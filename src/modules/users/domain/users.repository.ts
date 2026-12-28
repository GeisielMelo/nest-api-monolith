import type { DomainEvent } from '../../../common/events/domain-events.js'
import type { User } from './user.js'

export abstract class UsersRepository {
  abstract findById(id: string): Promise<User | null>
  abstract findByEmail(email: string): Promise<User | null>
  abstract create(user: User, events: DomainEvent[]): Promise<void>
  abstract update(user: User, events: DomainEvent[]): Promise<void>
  abstract remove(id: string, events: DomainEvent[]): Promise<void>
}
