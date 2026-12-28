import { Injectable } from '@nestjs/common'
import { OnEvent } from '@nestjs/event-emitter'
import type { DeliveredEvent } from '../../common/events/domain-events.js'
import { AuthService } from './domain/auth.service.js'

@Injectable()
export class UserDeletedListener {
  constructor(private readonly auth: AuthService) {}

  @OnEvent('user.deleted', { suppressErrors: false })
  async closeSessions({ event }: DeliveredEvent<'user.deleted'>) {
    await this.auth.closeAllSessions(event.payload.userId)
  }
}
