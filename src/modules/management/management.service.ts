import { Injectable } from '@nestjs/common'
import { InjectModel } from '@nestjs/mongoose'
import type { Model, QueryFilter } from 'mongoose'
import type { DomainEvents } from '../../common/events/domain-events.js'
import type { Status } from '../credit-requests/domain/credit-request.js'
import { CustomerDocument } from './customer.schema.js'
import { RequestDocument } from './request.schema.js'

export interface RequestFilters {
  status?: Status
  customerId?: string
  minAmount?: number
  maxAmount?: number
}

function isDuplicateKey(error: unknown): boolean {
  return (error as { code?: number }).code === 11000
}

@Injectable()
export class ManagementService {
  constructor(
    @InjectModel(CustomerDocument.name) private readonly customers: Model<CustomerDocument>,
    @InjectModel(RequestDocument.name) private readonly requests: Model<RequestDocument>,
  ) {}

  async addCustomer({ userId, name, email, createdAt }: DomainEvents['user.created']) {
    await this.customers.updateOne(
      { _id: userId },
      { $setOnInsert: { name, email, createdAt: new Date(createdAt), deleted: false } },
      { upsert: true },
    )
  }

  async renameCustomer({ userId, name }: DomainEvents['user.updated']) {
    await this.customers.updateOne({ _id: userId, deleted: false }, { $set: { name } })
  }

  async removeCustomer({ userId }: DomainEvents['user.deleted']) {
    await this.customers.updateOne(
      { _id: userId },
      { $set: { deleted: true }, $unset: { name: 1, email: 1, createdAt: 1 } },
      { upsert: true },
    )
    await this.requests.deleteMany({ customerId: userId })
  }

  async saveRequest({ id, ...snapshot }: DomainEvents['credit-request.changed']) {
    if (await this.customers.exists({ _id: snapshot.customerId, deleted: true })) return
    try {
      await this.requests.updateOne(
        { _id: id, version: { $lt: snapshot.version } },
        { $set: snapshot },
        { upsert: true },
      )
    } catch (error) {
      if (!isDuplicateKey(error)) throw error
    }
  }

  async searchCustomers(search: string | undefined, page: number, perPage: number) {
    const filter: QueryFilter<CustomerDocument> = { deleted: false }
    if (search) {
      const pattern = new RegExp(RegExp.escape(search), 'i')
      filter.$or = [{ name: pattern }, { email: pattern }]
    }
    const [items, total] = await Promise.all([
      this.customers
        .find(filter)
        .sort({ createdAt: -1, _id: 1 })
        .skip((page - 1) * perPage)
        .limit(perPage)
        .lean(),
      this.customers.countDocuments(filter),
    ])
    return { items, total }
  }

  async searchRequests(
    { status, customerId, minAmount, maxAmount }: RequestFilters,
    page: number,
    perPage: number,
  ) {
    const filter: QueryFilter<RequestDocument> = {}
    if (status) filter.status = status
    if (customerId) filter.customerId = customerId
    if (minAmount !== undefined || maxAmount !== undefined) {
      filter.amount = {
        ...(minAmount !== undefined && { $gte: minAmount }),
        ...(maxAmount !== undefined && { $lte: maxAmount }),
      }
    }
    const [requests, total] = await Promise.all([
      this.requests
        .find(filter)
        .sort({ createdAt: 1, _id: 1 })
        .skip((page - 1) * perPage)
        .limit(perPage)
        .lean(),
      this.requests.countDocuments(filter),
    ])
    const customers = await this.customers
      .find({ _id: { $in: requests.map((item) => item.customerId) } })
      .lean()
    const byId = new Map(customers.map((customer) => [customer._id, customer]))
    return { items: requests.map((item) => ({ ...item, customer: byId.get(item.customerId) })), total }
  }
}
