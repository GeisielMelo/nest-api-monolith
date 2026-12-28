import { Module } from '@nestjs/common'
import { UsersRepository } from './domain/users.repository.js'
import { UsersService } from './domain/users.service.js'
import { UsersController } from './http/users.controller.js'
import { PostgresUsersRepository } from './persistence/postgres-users.repository.js'

@Module({
  controllers: [UsersController],
  providers: [UsersService, { provide: UsersRepository, useClass: PostgresUsersRepository }],
  exports: [UsersService],
})
export class UsersModule {}
