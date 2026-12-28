import { Injectable } from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import { isUUID } from 'class-validator'
import { createHash, randomBytes, randomUUID } from 'node:crypto'
import { DomainError } from '../../../common/errors/domain.error.js'
import type { AuthenticatedUser } from '../../../common/http/access.js'
import type { Role, User } from '../../users/domain/user.js'
import { type NewCustomer, UsersService } from '../../users/domain/users.service.js'
import { SessionsRepository } from './sessions.repository.js'

export const ACCESS_LIFETIME = 15 * 60 * 1000
export const REFRESH_LIFETIME = 7 * 24 * 60 * 60 * 1000

export interface Tokens {
  access: string
  refresh: string
}

interface AccessClaims {
  sub: string
  sid: string
  role: Role
}

@Injectable()
export class AuthService {
  constructor(
    private readonly users: UsersService,
    private readonly sessions: SessionsRepository,
    private readonly jwt: JwtService,
  ) {}

  async signUp(customer: NewCustomer) {
    const user = await this.users.registerCustomer(customer)
    return { user, tokens: await this.openSession(user) }
  }

  async signIn(email: string, password: string) {
    const user = await this.users.authenticate(email, password)
    return { user, tokens: await this.openSession(user) }
  }

  async refresh(token: string | undefined): Promise<Tokens> {
    const { sessionId, secret } = this.readRefresh(token)
    const session = sessionId ? await this.sessions.find(sessionId) : null
    if (!sessionId || !session || session.expiresAt <= new Date()) throw this.expired()

    const next = this.newRefreshSecret()
    const rotated = await this.sessions.rotate(sessionId, this.hash(secret), {
      refreshHash: next.hash,
      expiresAt: this.refreshExpiration(),
    })
    if (!rotated) {
      await this.sessions.remove(sessionId)
      throw this.expired()
    }

    const user = await this.users.get(session.userId)
    return { access: this.signAccess(user, sessionId), refresh: `${sessionId}.${next.secret}` }
  }

  async signOut(token: string | undefined): Promise<void> {
    const { sessionId, secret } = this.readRefresh(token)
    if (!sessionId) return
    const session = await this.sessions.find(sessionId)
    if (session?.refreshHash === this.hash(secret)) await this.sessions.remove(sessionId)
  }

  async identify(token: string | undefined): Promise<AuthenticatedUser> {
    const claims = this.readAccess(token)
    if (!claims || !(await this.sessions.isActive(claims.sid))) {
      throw new DomainError('unauthenticated', 'not_signed_in', 'Sign in to continue.')
    }
    return { id: claims.sub, role: claims.role }
  }

  async closeAllSessions(userId: string): Promise<void> {
    await this.sessions.removeAllFrom(userId)
  }

  private async openSession(user: User): Promise<Tokens> {
    const id = randomUUID()
    const { secret, hash } = this.newRefreshSecret()
    await this.sessions.create({
      id,
      userId: user.id,
      refreshHash: hash,
      expiresAt: this.refreshExpiration(),
    })
    return { access: this.signAccess(user, id), refresh: `${id}.${secret}` }
  }

  private signAccess(user: User, sessionId: string): string {
    const claims: AccessClaims = { sub: user.id, sid: sessionId, role: user.role }
    return this.jwt.sign(claims, { expiresIn: ACCESS_LIFETIME / 1000 })
  }

  private readAccess(token: string | undefined): AccessClaims | null {
    if (!token) return null
    try {
      return this.jwt.verify<AccessClaims>(token)
    } catch {
      return null
    }
  }

  private readRefresh(token = '') {
    const [sessionId = '', secret = ''] = token.split('.')
    return { sessionId: isUUID(sessionId) ? sessionId : null, secret }
  }

  private newRefreshSecret() {
    const secret = randomBytes(32).toString('base64url')
    return { secret, hash: this.hash(secret) }
  }

  private hash(secret: string): string {
    return createHash('sha256').update(secret).digest('hex')
  }

  private refreshExpiration(): Date {
    return new Date(Date.now() + REFRESH_LIFETIME)
  }

  private expired() {
    return new DomainError('unauthenticated', 'session_expired', 'The session has ended. Sign in again.')
  }
}
