import { INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import { Logger } from 'nestjs-pino';
import { DomainExceptionFilter } from '../interceptors/filters/domain-exception.filter';
import { requestContextMiddleware } from '../interceptors/middlewares/request-context.middleware';
import { Env } from './env';

export function configureApp(app: INestApplication, options: { swagger?: boolean } = {}): void {
  const config = app.get(ConfigService<Env, true>);

  try {
    app.useLogger(app.get(Logger));
  } catch {
  }
  app.getHttpAdapter().getInstance().set('trust proxy', 1);
  app.use(requestContextMiddleware);
  app.use(helmet());
  app.enableCors({
    origin: config.get('CORS_ORIGINS', { infer: true }).split(',').map((o) => o.trim()),
    methods: ['GET', 'POST', 'PATCH', 'OPTIONS'],
    exposedHeaders: ['x-request-id'],
  });
  app.setGlobalPrefix('api/v1', { exclude: ['health/live', 'health/ready'] });
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
  app.useGlobalFilters(new DomainExceptionFilter());
  app.enableShutdownHooks();

  if (options.swagger) {
    const swagger = new DocumentBuilder()
      .setTitle('scheduling-bff')
      .setDescription('Interface entry point: composes scheduling-service and notifications-service')
      .setVersion('1.0.0')
      .addBearerAuth()
      .build();
    SwaggerModule.setup('docs', app, SwaggerModule.createDocument(app, swagger));
  }
}
