/** An account email, ready for any provider. Plain text, bilingual. */
export interface AuthEmail {
  readonly to: string;
  readonly subject: string;
  readonly text: string;
}

// The account has no language yet when these are sent (the profile comes
// later), so every account email is written in Spanish and English.

export function verificationEmail(to: string, link: string): AuthEmail {
  return {
    to,
    subject: 'Confirma tu correo · Confirm your email · Vitivo',
    text: [
      'Confirma tu correo para publicar en Vitivo:',
      link,
      '',
      'Confirm your email to publish on Vitivo:',
      link,
      '',
      'Si no creaste una cuenta, ignora este correo.',
      'If you did not create an account, ignore this email.',
    ].join('\n'),
  };
}

export function passwordResetEmail(to: string, link: string): AuthEmail {
  return {
    to,
    subject: 'Cambia tu contraseña · Reset your password · Vitivo',
    text: [
      'Cambia tu contraseña de Vitivo con este enlace:',
      link,
      '',
      'Reset your Vitivo password with this link:',
      link,
      '',
      'Si no lo pediste, ignora este correo: tu contraseña no cambia.',
      'If you did not ask for it, ignore this email: your password stays the same.',
    ].join('\n'),
  };
}
