import { Body, Controller, Delete, Get, HttpCode, Patch } from '@nestjs/common'
import { type AuthenticatedUser, CurrentUser, OnlyFor } from '../../../common/http/access.js'
import { UsersService } from '../domain/users.service.js'
import { presentUser, UpdateUserDto } from './user.dto.js'

@Controller('users/me')
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get()
  async show(@CurrentUser() { id }: AuthenticatedUser) {
    return presentUser(await this.users.get(id))
  }

  @Patch()
  async update(@CurrentUser() { id }: AuthenticatedUser, @Body() changes: UpdateUserDto) {
    return presentUser(await this.users.update(id, changes))
  }

  @Delete()
  @OnlyFor('customer')
  @HttpCode(204)
  async remove(@CurrentUser() { id }: AuthenticatedUser) {
    await this.users.remove(id)
  }
}
