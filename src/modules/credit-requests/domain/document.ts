import { DomainError } from '../../../common/errors/domain.error.js'

export const MAX_DOCUMENT_SIZE = 5 * 1024 * 1024

const SIGNATURES = [
  { type: 'application/pdf', extension: 'pdf', bytes: Buffer.from('%PDF-') },
  { type: 'image/png', extension: 'png', bytes: Buffer.from('89504e470d0a1a0a', 'hex') },
  { type: 'image/jpeg', extension: 'jpg', bytes: Buffer.from('ffd8ff', 'hex') },
]

export function identifyDocument(content: Buffer) {
  const match = SIGNATURES.find(({ bytes }) => content.subarray(0, bytes.length).equals(bytes))
  if (!match) throw new DomainError('invalid', 'invalid_document', 'Send the document as PDF, PNG or JPG.')
  return { type: match.type, extension: match.extension }
}

export function extensionOf(type: string): string {
  return SIGNATURES.find((signature) => signature.type === type)?.extension ?? 'bin'
}
