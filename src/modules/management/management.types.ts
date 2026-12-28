import {
  ArgsType,
  Field,
  Float,
  GraphQLISODateTime,
  ID,
  Int,
  ObjectType,
  registerEnumType,
} from '@nestjs/graphql'
import { IsIn, IsInt, IsNumber, IsOptional, IsString, IsUUID, Max, MaxLength, Min } from 'class-validator'
import { type Status, STATUSES } from '../credit-requests/domain/credit-request.js'

const RequestStatus = Object.fromEntries(STATUSES.map((status) => [status, status]))

registerEnumType(RequestStatus, { name: 'RequestStatus' })

@ObjectType()
export class Customer {
  @Field(() => ID)
  id: string

  @Field(() => String)
  name: string

  @Field(() => String)
  email: string

  @Field(() => GraphQLISODateTime)
  createdAt: Date
}

@ObjectType()
export class CreditRequestView {
  @Field(() => ID)
  id: string

  @Field(() => Customer, { nullable: true })
  customer?: Customer

  @Field(() => Float)
  amount: number

  @Field(() => Int)
  installments: number

  @Field(() => Float)
  monthlyIncome: number

  @Field(() => RequestStatus)
  status: Status

  @Field(() => String, { nullable: true })
  reason: string | null

  @Field(() => Boolean)
  hasDocument: boolean

  @Field(() => GraphQLISODateTime)
  createdAt: Date

  @Field(() => GraphQLISODateTime)
  updatedAt: Date
}

@ObjectType()
export class CustomerPage {
  @Field(() => [Customer])
  items: Customer[]

  @Field(() => Int)
  total: number
}

@ObjectType()
export class CreditRequestPage {
  @Field(() => [CreditRequestView])
  items: CreditRequestView[]

  @Field(() => Int)
  total: number
}

@ArgsType()
class PageArgs {
  @Field(() => Int, { defaultValue: 1 })
  @IsInt()
  @Min(1)
  page: number

  @Field(() => Int, { defaultValue: 20 })
  @IsInt()
  @Min(1)
  @Max(100)
  perPage: number
}

@ArgsType()
export class CustomersArgs extends PageArgs {
  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string
}

@ArgsType()
export class CreditRequestsArgs extends PageArgs {
  @Field(() => RequestStatus, { nullable: true })
  @IsOptional()
  @IsIn(STATUSES)
  status?: Status

  @Field(() => ID, { nullable: true })
  @IsOptional()
  @IsUUID()
  customerId?: string

  @Field(() => Float, { nullable: true })
  @IsOptional()
  @IsNumber()
  minAmount?: number

  @Field(() => Float, { nullable: true })
  @IsOptional()
  @IsNumber()
  maxAmount?: number
}
