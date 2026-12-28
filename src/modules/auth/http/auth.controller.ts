import { Body, Controller, HttpCode, Inject, Post, Req, Res } from '@nestjs/common'
import type { CookieOptions, Request, Response } from 'express'
import { Public } from '../../../common/http/access.js'
import { SETTINGS, type Settings } from '../../../config/settings.js'
import { presentUser } from '../../users/http/user.dto.js'
import { ACCESS_LIFETIME, AuthService, REFRESH_LIFETIME, type Tokens } from '../domain/auth.service.js'
import { SignInDto, SignUpDto } from './auth.dto.js'

export const ACCESS_COOKIE = 'access_token'
export const REFRESH_COOKIE = 'refresh_token'

@Public()
@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    @Inject(SETTINGS) private readonly settings: Settings,
  ) {}

  @Post('sign-up')
  async signUp(@Body() data: SignUpDto, @Res({ passthrough: true }) response: Response) {
    const { user, tokens } = await this.auth.signUp(data)
    this.setCookies(response, tokens)
    return presentUser(user)
  }

  @Post('sign-in')
  @HttpCode(200)
  async signIn(@Body() { email, password }: SignInDto, @Res({ passthrough: true }) response: Response) {
    const { user, tokens } = await this.auth.signIn(email, password)
    this.setCookies(response, tokens)
    return presentUser(user)
  }

  @Post('refresh')
  @HttpCode(204)
  async refresh(@Req() request: Request, @Res({ passthrough: true }) response: Response) {
    this.setCookies(response, await this.auth.refresh(request.cookies[REFRESH_COOKIE]))
  }

  @Post('sign-out')
  @HttpCode(204)
  async signOut(@Req() request: Request, @Res({ passthrough: true }) response: Response) {
    await this.auth.signOut(request.cookies[REFRESH_COOKIE])
    response.clearCookie(ACCESS_COOKIE, this.cookie('/'))
    response.clearCookie(REFRESH_COOKIE, this.cookie('/api/v1/auth'))
  }

  private setCookies(response: Response, { access, refresh }: Tokens) {
    response.cookie(ACCESS_COOKIE, access, { ...this.cookie('/'), maxAge: ACCESS_LIFETIME })
    response.cookie(REFRESH_COOKIE, refresh, { ...this.cookie('/api/v1/auth'), maxAge: REFRESH_LIFETIME })
  }

  private cookie(path: string): CookieOptions {
    return { httpOnly: true, sameSite: 'strict', secure: this.settings.secureCookies, path }
  }
}
