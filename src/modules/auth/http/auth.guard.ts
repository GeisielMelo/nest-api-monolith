import { type CanActivate, type ExecutionContext, Injectable } from '@nestjs/common'
import { Reflector } from '@nestjs/core'
import { DomainError } from '../../../common/errors/domain.error.js'
import { PUBLIC, requestFrom, ROLE } from '../../../common/http/access.js'
import type { Role } from '../../users/domain/user.js'
import { AuthService } from '../domain/auth.service.js'
import { ACCESS_COOKIE } from './auth.controller.js'

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly auth: AuthService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext) {
    const targets = [context.getHandler(), context.getClass()]
    if (this.reflector.getAllAndOverride<boolean>(PUBLIC, targets)) return true

    const request = requestFrom(context)
    request.user = await this.auth.identify(request.cookies[ACCESS_COOKIE])

    const role = this.reflector.getAllAndOverride<Role>(ROLE, targets)
    if (role && role !== request.user.role) {
      throw new DomainError('forbidden', 'not_allowed', 'Your account cannot do this.')
    }
    return true
  }
}
