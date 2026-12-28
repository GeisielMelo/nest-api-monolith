import { createParamDecorator, type ExecutionContext, SetMetadata } from '@nestjs/common'
import { type GqlContextType, GqlExecutionContext } from '@nestjs/graphql'
import type { Request } from 'express'
import type { Role } from '../../modules/users/domain/user.js'

export interface AuthenticatedUser {
  id: string
  role: Role
  sessionId: string
}

export type AuthenticatedRequest = Request & { user?: AuthenticatedUser }

export const PUBLIC = Symbol('public')
export const ROLE = Symbol('role')

export const Public = () => SetMetadata(PUBLIC, true)
export const OnlyFor = (role: Role) => SetMetadata(ROLE, role)

export function requestFrom(context: ExecutionContext): AuthenticatedRequest {
  return context.getType<GqlContextType>() === 'graphql'
    ? GqlExecutionContext.create(context).getContext<{ req: AuthenticatedRequest }>().req
    : context.switchToHttp().getRequest<AuthenticatedRequest>()
}

export const CurrentUser = createParamDecorator(
  (_: unknown, context: ExecutionContext) => requestFrom(context).user,
)
