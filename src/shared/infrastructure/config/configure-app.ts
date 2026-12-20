import { INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import { Logger } from 'nestjs-pino';
import { DomainExceptionFilter } from '../interceptors/filters/domain-exception.filter';
import { requestContextMiddleware } from '../interceptors/middlewares/request-context.middleware';
import { Env } from './env';

/** Misma configuración para el servidor real y para las pruebas e2e. */
export function configureApp(app: INestApplication, opciones: { swagger?: boolean } = {}): void {
  const config = app.get(ConfigService<Env, true>);

  try {
    app.useLogger(app.get(Logger));
  } catch {
    /* sin LoggerModule (pruebas): se usa el logger por defecto */
  }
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

  if (opciones.swagger) {
    const swagger = new DocumentBuilder()
      .setTitle('agenda-bff')
      .setDescription('Punto de entrada de la interfaz: compone agenda-service y notificaciones-service')
      .setVersion('1.0.0')
      .build();
    SwaggerModule.setup('docs', app, SwaggerModule.createDocument(app, swagger));
  }
}
