import { IsOptional, IsString, Length } from 'class-validator'
import { Trim } from '../../../common/http/trim.js'
import type { User } from '../domain/user.js'

export class UpdateUserDto {
  @IsOptional()
  @Trim()
  @IsString()
  @Length(2, 100)
  name?: string

  @IsOptional()
  @IsString()
  @Length(8, 128)
  password?: string

  @IsOptional()
  @IsString()
  @Length(1, 128)
  currentPassword?: string
}

export function presentUser({ id, name, email, role, createdAt }: User) {
  return { id, name, email, role, createdAt }
}
