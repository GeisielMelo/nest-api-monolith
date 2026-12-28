import { Injectable } from '@nestjs/common'
import { randomUUID } from 'node:crypto'
import { DomainError } from '../../../common/errors/domain.error.js'
import { hashPassword, verifyPassword } from './password.js'
import type { User } from './user.js'
import { UsersRepository } from './users.repository.js'

export interface NewCustomer {
  name: string
  email: string
  password: string
}

export interface AccountChanges {
  name?: string
  password?: string
  currentPassword?: string
}

@Injectable()
export class UsersService {
  private readonly unknownUserHash = hashPassword(randomUUID())

  constructor(private readonly users: UsersRepository) {}

  async registerCustomer({ name, email, password }: NewCustomer): Promise<User> {
    const user: User = {
      id: randomUUID(),
      name,
      email,
      passwordHash: await hashPassword(password),
      role: 'customer',
      createdAt: new Date(),
    }
    await this.users.create(user, [
      {
        name: 'user.created',
        payload: { userId: user.id, name, email, createdAt: user.createdAt.toISOString() },
      },
    ])
    return user
  }

  async authenticate(email: string, password: string): Promise<User> {
    const user = await this.users.findByEmail(email)
    const matches = await verifyPassword(password, user?.passwordHash ?? (await this.unknownUserHash))
    if (!user || !matches) {
      throw new DomainError('unauthenticated', 'wrong_credentials', 'The e-mail or password is wrong.')
    }
    return user
  }

  async get(id: string): Promise<User> {
    const user = await this.users.findById(id)
    if (!user) throw new DomainError('not_found', 'user_not_found', 'This account does not exist.')
    return user
  }

  async findContact(id: string): Promise<Pick<User, 'name' | 'email'> | null> {
    const user = await this.users.findById(id)
    return user && { name: user.name, email: user.email }
  }

  async update(id: string, { name, password, currentPassword }: AccountChanges): Promise<User> {
    const user = await this.get(id)
    if (password !== undefined) {
      if (!currentPassword || !(await verifyPassword(currentPassword, user.passwordHash))) {
        throw new DomainError('invalid', 'wrong_password', 'The current password is wrong.')
      }
      user.passwordHash = await hashPassword(password)
    }
    if (name !== undefined) user.name = name
    await this.users.update(user, [{ name: 'user.updated', payload: { userId: id, name: user.name } }])
    return user
  }

  async remove(id: string): Promise<void> {
    await this.users.remove(id, [{ name: 'user.deleted', payload: { userId: id } }])
  }
}
