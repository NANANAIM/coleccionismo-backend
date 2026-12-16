import { Logger, Module } from '@nestjs/common';
import { DATABASE, type Database } from '../../db/database.js';
import { EMAIL_SENDER, type EmailSender } from './application/email-sender.js';
import {
  SendPasswordResetEmail,
  SendVerificationEmail,
} from './application/send-auth-emails.use-case.js';
import { readAuthConfig } from './infrastructure/auth-config.js';
import { AUTH, createAuth, type Auth } from './infrastructure/better-auth.js';
import {
  LoggingEmailSender,
  logsEmailContent,
} from './infrastructure/logging-email-sender.js';

@Module({
  providers: [
    {
      provide: EMAIL_SENDER,
      useFactory: (): EmailSender =>
        new LoggingEmailSender(logsEmailContent(process.env.NODE_ENV)),
    },
    {
      provide: SendVerificationEmail,
      useFactory: (sender: EmailSender): SendVerificationEmail =>
        new SendVerificationEmail(sender),
      inject: [EMAIL_SENDER],
    },
    {
      provide: SendPasswordResetEmail,
      useFactory: (sender: EmailSender): SendPasswordResetEmail =>
        new SendPasswordResetEmail(sender),
      inject: [EMAIL_SENDER],
    },
    {
      provide: AUTH,
      useFactory: (
        db: Database,
        verification: SendVerificationEmail,
        passwordReset: SendPasswordResetEmail,
      ): Auth => {
        const logger = new Logger('Auth');
        return createAuth({
          db,
          config: readAuthConfig(process.env),
          sendVerificationEmail: (link) => verification.execute(link),
          sendPasswordResetEmail: (link) => passwordReset.execute(link),
          onEmailError: (kind) => {
            logger.error(`No se pudo enviar el correo (${kind}).`);
          },
        });
      },
      inject: [DATABASE, SendVerificationEmail, SendPasswordResetEmail],
    },
  ],
  exports: [AUTH],
})
export class AuthModule {}
