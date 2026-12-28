import { Readable } from 'node:stream'
import type { DomainEvent } from '../common/events/domain-events.js'
import { FileStorage, type StoredFile } from '../common/storage/file-storage.js'
import { CreditRequest, type CreditRequestState } from '../modules/credit-requests/domain/credit-request.js'
import { CreditRequestsRepository } from '../modules/credit-requests/domain/credit-requests.repository.js'

export class InMemoryCreditRequestsRepository extends CreditRequestsRepository {
  readonly rows = new Map<string, CreditRequestState>()
  readonly events: DomainEvent[] = []

  async findById(id: string) {
    const row = this.rows.get(id)
    return row ? CreditRequest.restore(row) : null
  }

  async findAllFrom(customerId: string) {
    return [...this.rows.values()]
      .filter((row) => row.customerId === customerId)
      .map((row) => CreditRequest.restore(row))
  }

  async listFrom(customerId: string, page: number, perPage: number) {
    const all = await this.findAllFrom(customerId)
    return { items: all.slice((page - 1) * perPage, page * perPage), total: all.length }
  }

  async create(request: CreditRequest) {
    this.store(request)
  }

  async save(request: CreditRequest, loadedVersion: number) {
    if (this.rows.get(request.data.id)?.version !== loadedVersion) throw new Error('The request changed')
    this.store(request)
  }

  async remove(id: string) {
    this.rows.delete(id)
  }

  private store(request: CreditRequest) {
    this.rows.set(request.data.id, { ...request.data })
    this.events.push(...request.pullEvents())
  }
}

export class InMemoryFileStorage extends FileStorage {
  readonly files = new Map<string, StoredFile>()

  async save(key: string, file: StoredFile) {
    this.files.set(key, file)
  }

  async open(key: string) {
    return Readable.from([this.files.get(key)?.content])
  }

  async remove(key: string) {
    this.files.delete(key)
  }
}
