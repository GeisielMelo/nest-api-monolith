import { Injectable, Logger } from '@nestjs/common'

export interface Email {
  to: string
  subject: string
  text: string
}

export abstract class Mailer {
  abstract send(email: Email): Promise<void>
}

@Injectable()
export class ConsoleMailer extends Mailer {
  private readonly logger = new Logger('Email')

  async send({ to, subject, text }: Email) {
    this.logger.log(`To: ${to} | ${subject} | ${text}`)
  }
}
