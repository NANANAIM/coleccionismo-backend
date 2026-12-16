import type { AuthEmail } from '../domain/auth-email.js';

export const EMAIL_SENDER = Symbol('EMAIL_SENDER');

/** Delivers an email. Implementations live in infrastructure. */
export interface EmailSender {
  send(email: AuthEmail): Promise<void>;
}
