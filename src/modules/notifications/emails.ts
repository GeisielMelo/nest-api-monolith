import type { Email } from './mailer.js'

export interface Contact {
  name: string
  email: string
}

export function welcomeEmail({ name, email }: Contact): Email {
  return {
    to: email,
    subject: 'Welcome',
    text: `Hi, ${name}. Your account is ready and you can ask for credit.`,
  }
}

export function decisionEmail({ name, email }: Contact, approved: boolean): Email {
  return {
    to: email,
    subject: approved ? 'Your credit was approved' : 'Your credit was not approved',
    text: approved
      ? `Hi, ${name}. Your credit request was approved.`
      : `Hi, ${name}. We could not approve your request. You can make a new one with another amount.`,
  }
}
