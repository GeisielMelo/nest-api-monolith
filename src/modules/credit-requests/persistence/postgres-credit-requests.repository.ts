import { Injectable } from '@nestjs/common'
import { DataSource } from 'typeorm'
import { DomainError } from '../../../common/errors/domain.error.js'
import { isUniqueViolation } from '../../../common/errors/unique-violation.js'
import { saveToOutbox } from '../../../common/events/outbox.js'
import type { Page } from '../../../common/http/pagination.js'
import { CreditRequest } from '../domain/credit-request.js'
import { CreditRequestsRepository } from '../domain/credit-requests.repository.js'
import { CreditRequestEntity } from './credit-request.entity.js'

@Injectable()
export class PostgresCreditRequestsRepository extends CreditRequestsRepository {
  constructor(private readonly dataSource: DataSource) {
    super()
  }

  async findById(id: string) {
    const row = await this.dataSource.manager.findOneBy(CreditRequestEntity, { id })
    return row && CreditRequest.restore(row)
  }

  async listFrom(customerId: string, page: number, perPage: number): Promise<Page<CreditRequest>> {
    const [rows, total] = await this.dataSource.manager.findAndCount(CreditRequestEntity, {
      where: { customerId },
      order: { createdAt: 'DESC', id: 'DESC' },
      skip: (page - 1) * perPage,
      take: perPage,
    })
    return { items: rows.map((row) => CreditRequest.restore(row)), total }
  }

  async findAllFrom(customerId: string) {
    const rows = await this.dataSource.manager.findBy(CreditRequestEntity, { customerId })
    return rows.map((row) => CreditRequest.restore(row))
  }

  async create(request: CreditRequest) {
    try {
      await this.dataSource.transaction(async (manager) => {
        await manager.insert(CreditRequestEntity, request.data)
        await saveToOutbox(manager, request.pullEvents())
      })
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new DomainError('conflict', 'request_already_open', 'You already have an open credit request.')
      }
      throw error
    }
  }

  async save(request: CreditRequest, loadedVersion: number) {
    await this.dataSource.transaction(async (manager) => {
      const { id, ...changes } = request.data
      const { affected } = await manager.update(CreditRequestEntity, { id, version: loadedVersion }, changes)
      if (!affected) {
        throw new DomainError('conflict', 'request_changed', 'The request changed meanwhile. Try again.')
      }
      await saveToOutbox(manager, request.pullEvents())
    })
  }

  async remove(id: string) {
    await this.dataSource.manager.delete(CreditRequestEntity, { id })
  }
}
