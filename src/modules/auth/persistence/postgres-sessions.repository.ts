import { Injectable } from '@nestjs/common'
import { DataSource, LessThan, MoreThan } from 'typeorm'
import { type Session, SessionsRepository } from '../domain/sessions.repository.js'
import { SessionEntity } from './session.entity.js'

@Injectable()
export class PostgresSessionsRepository extends SessionsRepository {
  constructor(private readonly dataSource: DataSource) {
    super()
  }

  private get sessions() {
    return this.dataSource.getRepository(SessionEntity)
  }

  async create(session: Session) {
    await this.sessions.delete({ userId: session.userId, expiresAt: LessThan(new Date()) })
    await this.sessions.insert(session)
  }

  isActive(id: string) {
    return this.sessions.existsBy({ id, expiresAt: MoreThan(new Date()) })
  }

  find(id: string) {
    return this.sessions.findOneBy({ id })
  }

  async rotate(id: string, currentHash: string, next: Pick<Session, 'refreshHash' | 'expiresAt'>) {
    const { affected } = await this.sessions.update({ id, refreshHash: currentHash }, next)
    return affected === 1
  }

  async remove(id: string) {
    await this.sessions.delete({ id })
  }

  async removeAllFrom(userId: string) {
    await this.sessions.delete({ userId })
  }
}
