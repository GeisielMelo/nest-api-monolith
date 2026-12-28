import { Injectable } from '@nestjs/common'
import { InjectModel } from '@nestjs/mongoose'
import type { Model, QueryFilter } from 'mongoose'
import type { Status } from '../credit-requests/domain/credit-request.js'
import { CustomerDocument } from './customer.schema.js'
import { RequestDocument } from './request.schema.js'

interface RequestFilters {
  status?: Status
  customerId?: string
  minAmount?: number
  maxAmount?: number
}

@Injectable()
export class ManagementSearch {
  constructor(
    @InjectModel(CustomerDocument.name) private readonly customerModel: Model<CustomerDocument>,
    @InjectModel(RequestDocument.name) private readonly requestModel: Model<RequestDocument>,
  ) {}

  async customers(search: string | undefined, page: number, perPage: number) {
    const filter: QueryFilter<CustomerDocument> = { deleted: false }
    if (search) {
      const pattern = new RegExp(RegExp.escape(search), 'i')
      filter.$or = [{ name: pattern }, { email: pattern }]
    }
    const [items, total] = await Promise.all([
      this.customerModel
        .find(filter)
        .sort({ createdAt: -1, _id: 1 })
        .skip((page - 1) * perPage)
        .limit(perPage)
        .lean(),
      this.customerModel.countDocuments(filter),
    ])
    return { items, total }
  }

  async creditRequests(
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
      this.requestModel
        .find(filter)
        .sort({ createdAt: 1, _id: 1 })
        .skip((page - 1) * perPage)
        .limit(perPage)
        .lean(),
      this.requestModel.countDocuments(filter),
    ])
    const customers = await this.customerModel
      .find({ _id: { $in: requests.map((item) => item.customerId) } })
      .lean()
    const byId = new Map(customers.map((customer) => [customer._id, customer]))
    return { items: requests.map((item) => ({ ...item, customer: byId.get(item.customerId) })), total }
  }
}
