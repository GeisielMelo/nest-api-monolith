import { ApolloDriver, type ApolloDriverConfig } from '@nestjs/apollo'
import { BullModule } from '@nestjs/bullmq'
import { Module } from '@nestjs/common'
import { GraphQLModule } from '@nestjs/graphql'
import { MongooseModule } from '@nestjs/mongoose'
import { SETTINGS, type Settings } from '../../config/settings.js'
import { CustomerDocument, CustomerSchema } from './customer.schema.js'
import { ManagementProjection } from './management-projection.service.js'
import { ManagementSearch } from './management-search.service.js'
import { ManagementProcessor } from './management.processor.js'
import { MANAGEMENT_QUEUE, ManagementQueue } from './management.queue.js'
import { ManagementResolver } from './management.resolver.js'
import { RequestDocument, RequestSchema } from './request.schema.js'

@Module({
  imports: [
    BullModule.registerQueue({ name: MANAGEMENT_QUEUE }),
    MongooseModule.forRootAsync({
      inject: [SETTINGS],
      useFactory: ({ mongoUrl }: Settings) => ({ uri: mongoUrl }),
    }),
    MongooseModule.forFeature([
      { name: CustomerDocument.name, schema: CustomerSchema },
      { name: RequestDocument.name, schema: RequestSchema },
    ]),
    GraphQLModule.forRoot<ApolloDriverConfig>({
      driver: ApolloDriver,
      autoSchemaFile: true,
      path: '/api/v1/graphql',
      graphiql: false,
      includeStacktraceInErrorResponses: false,
    }),
  ],
  providers: [
    ManagementProjection,
    ManagementSearch,
    ManagementQueue,
    ManagementProcessor,
    ManagementResolver,
  ],
})
export class ManagementModule {}
