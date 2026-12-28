export interface Session {
  id: string
  userId: string
  refreshHash: string
  expiresAt: Date
}

export abstract class SessionsRepository {
  abstract create(session: Session): Promise<void>
  abstract isActive(id: string): Promise<boolean>
  abstract find(id: string): Promise<Session | null>
  abstract rotate(
    id: string,
    currentHash: string,
    next: Pick<Session, 'refreshHash' | 'expiresAt'>,
  ): Promise<boolean>
  abstract remove(id: string): Promise<void>
  abstract removeAllFrom(userId: string): Promise<void>
}
