import type { Readable } from 'node:stream'

export interface StoredFile {
  content: Buffer
  type: string
}

export abstract class FileStorage {
  abstract save(key: string, file: StoredFile): Promise<void>
  abstract open(key: string): Promise<Readable>
  abstract remove(key: string): Promise<void>
}
