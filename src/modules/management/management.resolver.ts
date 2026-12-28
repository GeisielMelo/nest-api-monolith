import { Args, Query, Resolver } from '@nestjs/graphql'
import { OnlyFor } from '../../common/http/access.js'
import { fromCents, toCents } from '../credit-requests/domain/money.js'
import type { CustomerDocument } from './customer.schema.js'
import { ManagementService } from './management.service.js'
import {
  CreditRequestPage,
  CreditRequestsArgs,
  type CreditRequestView,
  type Customer,
  CustomerPage,
  CustomersArgs,
} from './management.types.js'

function presentCustomer({
  _id: id,
  name = '',
  email = '',
  createdAt = new Date(0),
}: CustomerDocument): Customer {
  return { id, name, email, createdAt }
}

@Resolver()
@OnlyFor('analyst')
export class ManagementResolver {
  constructor(private readonly management: ManagementService) {}

  @Query(() => CustomerPage)
  async customers(@Args() { search, page, perPage }: CustomersArgs): Promise<CustomerPage> {
    const { items, total } = await this.management.searchCustomers(search, page, perPage)
    return { items: items.map(presentCustomer), total }
  }

  @Query(() => CreditRequestPage)
  async creditRequests(@Args() args: CreditRequestsArgs): Promise<CreditRequestPage> {
    const { minAmount, maxAmount, page, perPage, ...filters } = args
    const { items, total } = await this.management.searchRequests(
      {
        ...filters,
        minAmount: minAmount === undefined ? undefined : toCents(minAmount),
        maxAmount: maxAmount === undefined ? undefined : toCents(maxAmount),
      },
      page,
      perPage,
    )
    return {
      items: items.map(
        ({ _id: id, customer, amount, monthlyIncome, status, ...request }): CreditRequestView => ({
          ...request,
          id,
          status: status as CreditRequestView['status'],
          amount: fromCents(amount),
          monthlyIncome: fromCents(monthlyIncome),
          customer: customer && !customer.deleted ? presentCustomer(customer) : undefined,
        }),
      ),
      total,
    }
  }
}
