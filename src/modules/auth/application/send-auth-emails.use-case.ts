import { passwordResetEmail, verificationEmail } from '../domain/auth-email.js';
import type { EmailSender } from './email-sender.js';

export interface AuthLink {
  readonly email: string;
  readonly url: string;
}

export class SendVerificationEmail {
  constructor(private readonly sender: EmailSender) {}

  execute({ email, url }: AuthLink): Promise<void> {
    return this.sender.send(verificationEmail(email, url));
  }
}

export class SendPasswordResetEmail {
  constructor(private readonly sender: EmailSender) {}

  execute({ email, url }: AuthLink): Promise<void> {
    return this.sender.send(passwordResetEmail(email, url));
  }
}
