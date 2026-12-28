import 'reflect-metadata'
import { Logger } from '@nestjs/common'
import { randomUUID } from 'node:crypto'
import { DataSource } from 'typeorm'
import { loadAnalystSettings, loadDatabaseSettings } from '../config/settings.js'
import { hashPassword } from '../modules/users/domain/password.js'
import { UserEntity } from '../modules/users/persistence/user.entity.js'
import { databaseOptions } from './data-source.js'

const logger = new Logger('Database')
const dataSource = await new DataSource(databaseOptions(loadDatabaseSettings().url)).initialize()

try {
  const applied = await dataSource.runMigrations()
  logger.log(`${applied.length} migrations applied`)

  const { name, email, password } = loadAnalystSettings()
  if (!(await dataSource.manager.existsBy(UserEntity, { email }))) {
    await dataSource.manager.insert(UserEntity, {
      id: randomUUID(),
      name,
      email,
      passwordHash: await hashPassword(password),
      role: 'analyst',
      createdAt: new Date(),
    })
    logger.log(`Analyst ${email} created`)
  }
} finally {
  await dataSource.destroy()
}
