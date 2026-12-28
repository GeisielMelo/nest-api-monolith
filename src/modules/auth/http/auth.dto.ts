import { IsEmail, IsString, Length, MaxLength } from 'class-validator'
import { NormalizeEmail, Trim } from '../../../common/http/trim.js'

export class SignInDto {
  @NormalizeEmail()
  @IsEmail()
  @MaxLength(254)
  email: string

  @IsString()
  @Length(1, 128)
  password: string
}

export class SignUpDto {
  @Trim()
  @IsString()
  @Length(2, 100)
  name: string

  @NormalizeEmail()
  @IsEmail()
  @MaxLength(254)
  email: string

  @IsString()
  @Length(8, 128)
  password: string
}
