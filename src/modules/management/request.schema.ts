import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose'
import type { Status } from '../credit-requests/domain/credit-request.js'

@Schema({ collection: 'credit_requests', versionKey: false })
export class RequestDocument {
  @Prop({ type: String })
  _id: string

  @Prop({ type: String, required: true, index: true })
  customerId: string

  @Prop({ type: Number, required: true })
  amount: number

  @Prop({ type: Number, required: true })
  installments: number

  @Prop({ type: Number, required: true })
  monthlyIncome: number

  @Prop({ type: String, required: true })
  status: Status

  @Prop({ type: String, default: null })
  reason: string | null

  @Prop({ type: Boolean, required: true })
  hasDocument: boolean

  @Prop({ type: Number, required: true })
  version: number

  @Prop({ type: Date, required: true })
  createdAt: Date

  @Prop({ type: Date, required: true })
  updatedAt: Date
}

export const RequestSchema = SchemaFactory.createForClass(RequestDocument)
RequestSchema.index({ status: 1, createdAt: 1 })
