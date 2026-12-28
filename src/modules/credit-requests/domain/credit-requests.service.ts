import { Injectable } from '@nestjs/common'
import { randomUUID } from 'node:crypto'
import { DomainError } from '../../../common/errors/domain.error.js'
import type { AuthenticatedUser } from '../../../common/http/access.js'
import { FileStorage } from '../../../common/storage/file-storage.js'
import { type AnalysisResult, CreditRequest, type CreditTerms } from './credit-request.js'
import { CreditRequestsRepository } from './credit-requests.repository.js'
import { extensionOf, identifyDocument } from './document.js'

@Injectable()
export class CreditRequestsService {
  constructor(
    private readonly requests: CreditRequestsRepository,
    private readonly storage: FileStorage,
  ) {}

  async open(terms: CreditTerms): Promise<CreditRequest> {
    const request = CreditRequest.open(terms)
    await this.requests.create(request)
    return request
  }

  list(customerId: string, page: number, perPage: number) {
    return this.requests.listFrom(customerId, page, perPage)
  }

  async getOwn(id: string, customerId: string): Promise<CreditRequest> {
    const request = await this.requests.findById(id)
    if (request?.data.customerId !== customerId) throw this.notFound()
    return request
  }

  async attachDocument(id: string, customerId: string, content: Buffer): Promise<CreditRequest> {
    const request = await this.getOwn(id, customerId)
    const { type, extension } = identifyDocument(content)
    const key = `${customerId}/${id}/${randomUUID()}.${extension}`
    const { version } = request.data
    request.attachDocument(key, type)

    await this.storage.save(key, { content, type })
    try {
      await this.requests.save(request, version)
    } catch (error) {
      await this.storage.remove(key)
      throw error
    }
    return request
  }

  async openDocument(id: string, user: AuthenticatedUser) {
    const request =
      user.role === 'analyst' ? await this.requests.findById(id) : await this.getOwn(id, user.id)
    if (!request) throw this.notFound()
    const { documentKey, documentType } = request.data
    if (!documentKey || !documentType) {
      throw new DomainError('not_found', 'document_not_found', 'This request has no document.')
    }
    return {
      content: await this.storage.open(documentKey),
      type: documentType,
      name: `proof-of-income-${id}.${extensionOf(documentType)}`,
    }
  }

  async cancel(id: string, customerId: string): Promise<void> {
    const request = await this.getOwn(id, customerId)
    const { version } = request.data
    request.cancel()
    await this.requests.save(request, version)
  }

  async review(id: string, analystId: string, approved: boolean, reason: string): Promise<CreditRequest> {
    const request = await this.requests.findById(id)
    if (!request) throw this.notFound()
    const { version } = request.data
    request.review(approved, reason, analystId)
    await this.requests.save(request, version)
    return request
  }

  async findForAnalysis(id: string): Promise<CreditRequest | null> {
    const request = await this.requests.findById(id)
    return request?.data.status === 'in_analysis' ? request : null
  }

  async applyAnalysis(request: CreditRequest, result: AnalysisResult, reason: string): Promise<void> {
    const { version } = request.data
    request.applyAnalysis(result, reason)
    await this.requests.save(request, version)
  }

  async removeAllFrom(customerId: string): Promise<void> {
    for (const { data } of await this.requests.findAllFrom(customerId)) {
      if (data.documentKey) await this.storage.remove(data.documentKey)
      await this.requests.remove(data.id)
    }
  }

  private notFound() {
    return new DomainError('not_found', 'request_not_found', 'This credit request does not exist.')
  }
}
