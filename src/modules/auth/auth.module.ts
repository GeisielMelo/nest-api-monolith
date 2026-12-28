import { Module } from '@nestjs/common'
import { APP_GUARD } from '@nestjs/core'
import { JwtModule } from '@nestjs/jwt'
import { SETTINGS, type Settings } from '../../config/settings.js'
import { UsersModule } from '../users/users.module.js'
import { AuthService } from './domain/auth.service.js'
import { SessionsRepository } from './domain/sessions.repository.js'
import { AuthController } from './http/auth.controller.js'
import { AuthGuard } from './http/auth.guard.js'
import { PostgresSessionsRepository } from './persistence/postgres-sessions.repository.js'
import { UserDeletedListener } from './user-deleted.listener.js'

@Module({
  imports: [
    UsersModule,
    JwtModule.registerAsync({
      inject: [SETTINGS],
      useFactory: ({ accessTokenSecret }: Settings) => ({
        secret: accessTokenSecret,
        signOptions: { algorithm: 'HS256' },
        verifyOptions: { algorithms: ['HS256'] },
      }),
    }),
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    UserDeletedListener,
    { provide: SessionsRepository, useClass: PostgresSessionsRepository },
    { provide: APP_GUARD, useClass: AuthGuard },
  ],
})
export class AuthModule {}
