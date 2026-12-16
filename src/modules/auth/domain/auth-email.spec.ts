import { passwordResetEmail, verificationEmail } from './auth-email.js';

const LINK = 'https://api.vitivo.app/auth/verify-email?token=abc';

describe('verificationEmail', () => {
  it('is addressed to the account and carries the link', () => {
    const email = verificationEmail('ana@example.com', LINK);
    expect(email.to).toBe('ana@example.com');
    expect(email.text).toContain(LINK);
  });

  it('is written in Spanish and English', () => {
    const email = verificationEmail('ana@example.com', LINK);
    expect(email.subject).toContain('Confirma tu correo');
    expect(email.subject).toContain('Confirm your email');
    expect(email.text).toContain('Confirma tu correo');
    expect(email.text).toContain('Confirm your email');
  });
});

describe('passwordResetEmail', () => {
  it('is addressed to the account and carries the link', () => {
    const email = passwordResetEmail('ana@example.com', LINK);
    expect(email.to).toBe('ana@example.com');
    expect(email.text).toContain(LINK);
  });

  it('is written in Spanish and English and says what to do if unexpected', () => {
    const email = passwordResetEmail('ana@example.com', LINK);
    expect(email.subject).toContain('Cambia tu contraseña');
    expect(email.subject).toContain('Reset your password');
    expect(email.text).toContain('Si no lo pediste');
    expect(email.text).toContain('If you did not ask');
  });

  it('differs from the verification email', () => {
    expect(passwordResetEmail('a@b.co', LINK).subject).not.toBe(
      verificationEmail('a@b.co', LINK).subject,
    );
  });
});
