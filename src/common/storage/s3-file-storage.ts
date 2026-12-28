import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3'
import { Inject, Injectable, type OnApplicationShutdown } from '@nestjs/common'
import { Readable } from 'node:stream'
import { SETTINGS, type Settings } from '../../config/settings.js'
import { FileStorage, type StoredFile } from './file-storage.js'

@Injectable()
export class S3FileStorage extends FileStorage implements OnApplicationShutdown {
  private readonly client: S3Client
  private readonly bucket: string

  constructor(@Inject(SETTINGS) { storage }: Settings) {
    super()
    this.bucket = storage.bucket
    this.client = new S3Client({
      endpoint: storage.endpoint,
      region: storage.region,
      forcePathStyle: true,
      credentials: { accessKeyId: storage.accessKey, secretAccessKey: storage.secretKey },
    })
  }

  async save(key: string, file: StoredFile) {
    await this.client.send(
      new PutObjectCommand({ Bucket: this.bucket, Key: key, Body: file.content, ContentType: file.type }),
    )
  }

  async open(key: string) {
    const { Body } = await this.client.send(new GetObjectCommand({ Bucket: this.bucket, Key: key }))
    if (!(Body instanceof Readable)) throw new Error(`The storage returned no content for ${key}`)
    return Body
  }

  async remove(key: string) {
    await this.client.send(new DeleteObjectCommand({ Bucket: this.bucket, Key: key }))
  }

  onApplicationShutdown() {
    this.client.destroy()
  }
}
