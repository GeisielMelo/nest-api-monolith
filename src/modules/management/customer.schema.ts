import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose'

@Schema({ collection: 'customers', versionKey: false })
export class CustomerDocument {
  @Prop({ type: String })
  _id: string

  @Prop({ type: String, index: true })
  name?: string

  @Prop({ type: String, index: true })
  email?: string

  @Prop({ type: Date })
  createdAt?: Date

  @Prop({ type: Boolean, default: false })
  deleted: boolean
}

export const CustomerSchema = SchemaFactory.createForClass(CustomerDocument)
