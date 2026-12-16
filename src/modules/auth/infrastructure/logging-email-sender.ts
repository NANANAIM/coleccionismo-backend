import { Logger } from '@nestjs/common';
import type { EmailSender } from '../application/email-sender.js';
import type { AuthEmail } from '../domain/auth-email.js';

/**
 * Email content goes to the log only when NODE_ENV says so explicitly.
 * Anything else, a missing value included, logs nothing personal: a
 * deployment that forgets NODE_ENV must not write valid reset links.
 */
export function logsEmailContent(nodeEnv: string | undefined): boolean {
  return nodeEnv === 'development' || nodeEnv === 'test';
}

/**
 * Temporary sender until a real email provider is chosen (PLAN.md).
 * In development it writes the email to the log, so a developer can open
 * the link. Otherwise it writes only a warning, without address or link.
 */
export class LoggingEmailSender implements EmailSender {
  private readonly logger = new Logger('Email');

  constructor(private readonly logContent: boolean) {}

  send(email: AuthEmail): Promise<void> {
    if (this.logContent) {
      this.logger.log(
        `Correo para ${email.to} · ${email.subject}\n${email.text}`,
      );
    } else {
      this.logger.warn(
        'Correo no enviado: falta configurar el proveedor de correo.',
      );
    }
    return Promise.resolve();
  }
}
