import type { DataSourceOptions } from 'typeorm'
import { OutboxMessage } from '../common/events/outbox-message.entity.js'
import { SessionEntity } from '../modules/auth/persistence/session.entity.js'
import { CreditRequestEntity } from '../modules/credit-requests/persistence/credit-request.entity.js'
import { UserEntity } from '../modules/users/persistence/user.entity.js'
import { CreateTables1798416000000 } from './migrations/1798416000000-create-tables.js'

export function databaseOptions(url: string): DataSourceOptions {
  return {
    type: 'postgres',
    url,
    entities: [UserEntity, SessionEntity, CreditRequestEntity, OutboxMessage],
    migrations: [CreateTables1798416000000],
    synchronize: false,
  }
}
