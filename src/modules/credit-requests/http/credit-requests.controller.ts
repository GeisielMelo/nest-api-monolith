import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  Res,
  StreamableFile,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common'
import { FileInterceptor } from '@nestjs/platform-express'
import type { Response } from 'express'
import { DomainError } from '../../../common/errors/domain.error.js'
import { type AuthenticatedUser, CurrentUser, OnlyFor } from '../../../common/http/access.js'
import { PageQuery } from '../../../common/http/pagination.js'
import { CreditRequestsService } from '../domain/credit-requests.service.js'
import { MAX_DOCUMENT_SIZE } from '../domain/document.js'
import { toCents } from '../../../common/money.js'
import { DecisionDto, OpenRequestDto, presentRequest } from './credit-request.dto.js'

@Controller('credit-requests')
export class CreditRequestsController {
  constructor(private readonly requests: CreditRequestsService) {}

  @Post()
  @OnlyFor('customer')
  async open(@CurrentUser() { id: customerId }: AuthenticatedUser, @Body() data: OpenRequestDto) {
    const request = await this.requests.open({
      customerId,
      amount: toCents(data.amount),
      installments: data.installments,
      monthlyIncome: toCents(data.monthlyIncome),
    })
    return presentRequest(request)
  }

  @Get()
  @OnlyFor('customer')
  async list(@CurrentUser() { id }: AuthenticatedUser, @Query() { page, perPage }: PageQuery) {
    const { items, total } = await this.requests.list(id, page, perPage)
    return { items: items.map(presentRequest), total, page, perPage }
  }

  @Get(':id')
  @OnlyFor('customer')
  async show(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: AuthenticatedUser) {
    return presentRequest(await this.requests.getOwn(id, user.id))
  }

  @Delete(':id')
  @OnlyFor('customer')
  @HttpCode(204)
  async cancel(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: AuthenticatedUser) {
    await this.requests.cancel(id, user.id)
  }

  @Post(':id/document')
  @OnlyFor('customer')
  @UseInterceptors(FileInterceptor('document', { limits: { fileSize: MAX_DOCUMENT_SIZE, files: 1 } }))
  async attachDocument(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
    @UploadedFile() file: Express.Multer.File | undefined,
  ) {
    if (!file) throw new DomainError('invalid', 'missing_document', 'Send the file in the "document" field.')
    return presentRequest(await this.requests.attachDocument(id, user.id, file.buffer))
  }

  @Get(':id/document')
  async openDocument(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Res({ passthrough: true }) response: Response,
  ) {
    const { content, type, name } = await this.requests.openDocument(id, user)
    response.setHeader('X-Content-Type-Options', 'nosniff')
    return new StreamableFile(content, { type, disposition: `attachment; filename="${name}"` })
  }

  @Post(':id/decision')
  @OnlyFor('analyst')
  @HttpCode(200)
  async decide(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() analyst: AuthenticatedUser,
    @Body() { approved, reason }: DecisionDto,
  ) {
    return presentRequest(await this.requests.review(id, analyst.id, approved, reason))
  }
}
