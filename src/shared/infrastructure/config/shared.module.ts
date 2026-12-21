import { Module } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { ErrorLoggingInterceptor } from '../interceptors/error-logging.interceptor';
import { HttpLoggingInterceptor } from '../interceptors/http-logging.interceptor';
import { HealthController } from './health.controller';

@Module({
  controllers: [HealthController],
  providers: [
    { provide: APP_INTERCEPTOR, useClass: HttpLoggingInterceptor },
    { provide: APP_INTERCEPTOR, useClass: ErrorLoggingInterceptor },
  ],
})
export class SharedModule {}
