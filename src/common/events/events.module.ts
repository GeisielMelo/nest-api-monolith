import { Module } from '@nestjs/common'
import { EventEmitterModule } from '@nestjs/event-emitter'
import { OutboxRelay } from './outbox-relay.service.js'

@Module({
  imports: [EventEmitterModule.forRoot()],
  providers: [OutboxRelay],
})
export class EventsModule {}
