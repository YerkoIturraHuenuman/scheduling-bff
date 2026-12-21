import { Global, Module } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { EventBusPort } from '@/shared/application/ports/event-bus.port';
import { EmitsChangeInterceptor } from '@/shared/infrastructure/interceptors/emits-change.interceptor';
import { InMemoryEventBus } from '@/shared/infrastructure/services/in-memory-event-bus';
import { StreamChangesUseCase } from './application/use-cases/stream-changes.use-case';
import { EventsController } from './infrastructure/controllers/events.controller';

@Global()
@Module({
  controllers: [EventsController],
  providers: [
    StreamChangesUseCase,
    { provide: EventBusPort, useClass: InMemoryEventBus },
    { provide: APP_INTERCEPTOR, useClass: EmitsChangeInterceptor },
  ],
  exports: [EventBusPort],
})
export class EventsModule {}
