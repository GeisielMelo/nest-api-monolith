import type { Page } from '../../../common/http/pagination.js'
import type { CreditRequest } from './credit-request.js'

export abstract class CreditRequestsRepository {
  abstract findById(id: string): Promise<CreditRequest | null>
  abstract listFrom(customerId: string, page: number, perPage: number): Promise<Page<CreditRequest>>
  abstract findAllFrom(customerId: string): Promise<CreditRequest[]>
  abstract create(request: CreditRequest): Promise<void>
  abstract save(request: CreditRequest, loadedVersion: number): Promise<void>
  abstract remove(id: string): Promise<void>
}
