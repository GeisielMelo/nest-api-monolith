import { Injectable } from '@nestjs/common'
import { InjectModel } from '@nestjs/mongoose'
import type { Model } from 'mongoose'
import type { DomainEvent, DomainEvents } from '../../common/events/domain-events.js'
import { CustomerDocument } from './customer.schema.js'
import { RequestDocument } from './request.schema.js'

function isDuplicateKey(error: unknown): boolean {
  return (error as { code?: number }).code === 11000
}

@Injectable()
export class ManagementProjection {
  constructor(
    @InjectModel(CustomerDocument.name) private readonly customers: Model<CustomerDocument>,
    @InjectModel(RequestDocument.name) private readonly requests: Model<RequestDocument>,
  ) {}

  async apply({ name, payload }: DomainEvent) {
    if (name === 'user.created') await this.addCustomer(payload)
    if (name === 'user.updated') await this.renameCustomer(payload)
    if (name === 'user.deleted') await this.removeCustomer(payload)
    if (name === 'credit-request.changed') await this.saveRequest(payload)
  }

  private async addCustomer({ userId, name, email, createdAt }: DomainEvents['user.created']) {
    await this.customers.updateOne(
      { _id: userId },
      { $setOnInsert: { name, email, createdAt: new Date(createdAt), deleted: false } },
      { upsert: true },
    )
  }

  private async renameCustomer({ userId, name }: DomainEvents['user.updated']) {
    await this.customers.updateOne({ _id: userId, deleted: false }, { $set: { name } })
  }

  private async removeCustomer({ userId }: DomainEvents['user.deleted']) {
    await this.customers.updateOne(
      { _id: userId },
      { $set: { deleted: true }, $unset: { name: 1, email: 1, createdAt: 1 } },
      { upsert: true },
    )
    await this.requests.deleteMany({ customerId: userId })
  }

  private async saveRequest({ id, ...snapshot }: DomainEvents['credit-request.changed']) {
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
}
