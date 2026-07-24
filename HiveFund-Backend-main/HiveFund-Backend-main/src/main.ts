import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Enable CORS
  app.enableCors({
    origin: true,
    credentials: true,
  });

  // Global validation pipe
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );

  // Swagger configuration
  const config = new DocumentBuilder()
    .setTitle('HiveFund API')
    .setDescription(
      'Community-powered insurance and investment platform for Zimbabwe\'s informal sector',
    )
    .setVersion('1.0')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        name: 'JWT',
        description: 'Enter JWT token',
        in: 'header',
      },
      'JWT',
    )
    .addTag('Authentication', 'User authentication and profile management')
    .addTag('Groups', 'Group management and member operations')
    .addTag('Contributions', 'Monthly contribution tracking')
    .addTag('Businesses', 'Business listings and verification')
    .addTag('Investments', 'Investment management and returns')
    .addTag('Claims', 'Health and emergency claims')
    .addTag('Withdrawals', 'Savings withdrawal requests')
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document, {
    swaggerOptions: {
      persistAuthorization: true,
      tagsSorter: 'alpha',
      operationsSorter: 'alpha',
    },
  });

  const port = process.env.PORT || 3000;
  await app.listen(port);

  console.log(`
╔════════════════════════════════════════════════════════════╗
║                                                            ║
║   🐝 HiveFund API - Running on port ${port}                  ║
║                                                            ║
║   📚 Swagger Docs: http://localhost:${port}/api/docs       ║
║   🔐 Health Check: http://localhost:${port}/                ║
║                                                            ║
╚════════════════════════════════════════════════════════════╝
  `);
}
bootstrap();
