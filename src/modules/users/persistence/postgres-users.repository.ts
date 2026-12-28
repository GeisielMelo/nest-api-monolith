import { Injectable } from '@nestjs/common'
import { DataSource } from 'typeorm'
import { DomainError } from '../../../common/errors/domain.error.js'
import { isUniqueViolation } from '../../../common/errors/unique-violation.js'
import type { DomainEvent } from '../../../common/events/domain-events.js'
import { saveToOutbox } from '../../../common/events/outbox.js'
import type { User } from '../domain/user.js'
import { UsersRepository } from '../domain/users.repository.js'
import { UserEntity } from './user.entity.js'

@Injectable()
export class PostgresUsersRepository extends UsersRepository {
  constructor(private readonly dataSource: DataSource) {
    super()
  }

  findById(id: string) {
    return this.dataSource.manager.findOneBy(UserEntity, { id })
  }

  findByEmail(email: string) {
    return this.dataSource.manager.findOneBy(UserEntity, { email })
  }

  async create(user: User, events: DomainEvent[]) {
    try {
      await this.dataSource.transaction(async (manager) => {
        await manager.insert(UserEntity, user)
        await saveToOutbox(manager, events)
      })
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new DomainError('conflict', 'email_in_use', 'There is already an account with this e-mail.')
      }
      throw error
    }
  }

  async update({ id, name, passwordHash }: User, events: DomainEvent[]) {
    await this.dataSource.transaction(async (manager) => {
      const { affected } = await manager.update(UserEntity, { id }, { name, passwordHash })
      if (affected) await saveToOutbox(manager, events)
    })
  }

  async remove(id: string, events: DomainEvent[]) {
    await this.dataSource.transaction(async (manager) => {
      const { affected } = await manager.delete(UserEntity, { id })
      if (affected) await saveToOutbox(manager, events)
    })
  }
}
