import type { AuthEmail } from '../domain/auth-email.js';
import type { EmailSender } from './email-sender.js';
import {
  SendPasswordResetEmail,
  SendVerificationEmail,
} from './send-auth-emails.use-case.js';

function recordingSender(): EmailSender & { sent: AuthEmail[] } {
  const sent: AuthEmail[] = [];
  return {
    sent,
    send: vi.fn((email: AuthEmail) => {
      sent.push(email);
      return Promise.resolve();
    }),
  };
}

const LINK = 'http://localhost:3000/auth/reset-password/tok?callbackURL=%2F';

describe('SendVerificationEmail', () => {
  it('sends the verification email with the link to the account', async () => {
    const sender = recordingSender();
    await new SendVerificationEmail(sender).execute({
      email: 'ana@example.com',
      url: LINK,
    });
    expect(sender.sent).toHaveLength(1);
    expect(sender.sent[0]?.to).toBe('ana@example.com');
    expect(sender.sent[0]?.subject).toContain('Confirma tu correo');
    expect(sender.sent[0]?.text).toContain(LINK);
  });

  it('lets a sending failure reach the caller', async () => {
    const sender: EmailSender = {
      send: vi.fn(() => Promise.reject(new Error('provider down'))),
    };
    await expect(
      new SendVerificationEmail(sender).execute({
        email: 'ana@example.com',
        url: LINK,
      }),
    ).rejects.toThrow('provider down');
  });
});

describe('SendPasswordResetEmail', () => {
  it('sends the reset email with the link to the account', async () => {
    const sender = recordingSender();
    await new SendPasswordResetEmail(sender).execute({
      email: 'ana@example.com',
      url: LINK,
    });
    expect(sender.sent).toHaveLength(1);
    expect(sender.sent[0]?.to).toBe('ana@example.com');
    expect(sender.sent[0]?.subject).toContain('Cambia tu contraseña');
    expect(sender.sent[0]?.text).toContain(LINK);
  });
});
