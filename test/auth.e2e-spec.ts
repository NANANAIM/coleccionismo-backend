import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import {
  EMAIL_SENDER,
  type EmailSender,
} from '../src/modules/auth/application/email-sender.js';
import type { AuthEmail } from '../src/modules/auth/domain/auth-email.js';

// The web app's origin: Better Auth only accepts cookie requests from
// trusted origins, which are the same as CORS_ORIGINS.
const ORIGIN = 'http://localhost:8081';
const PASSWORD = 'correct-horse-1';

class RecordingEmailSender implements EmailSender {
  readonly sent: AuthEmail[] = [];

  send(email: AuthEmail): Promise<void> {
    this.sent.push(email);
    return Promise.resolve();
  }

  lastTo(address: string): AuthEmail | undefined {
    return this.sent.filter((email) => email.to === address).at(-1);
  }
}

/** First link in an email body. */
function linkIn(email: AuthEmail | undefined): URL {
  const match = /https?:\/\/\S+/.exec(email?.text ?? '');
  if (!match) throw new Error('El correo no trae enlace');
  return new URL(match[0]);
}

function newEmail(): string {
  return `user-${randomUUID()}@example.com`;
}

describe('Better Auth on /auth (e2e)', () => {
  let app: INestApplication<App>;
  let emails: RecordingEmailSender;

  beforeAll(async () => {
    emails = new RecordingEmailSender();
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(EMAIL_SENDER)
      .useValue(emails)
      .compile();
    const nestApp = moduleRef.createNestApplication<NestExpressApplication>();
    configureApp(nestApp);
    await nestApp.init();
    app = nestApp;
  });

  afterAll(async () => {
    await app.close();
  });

  /** A cookie-keeping client, like one browser. */
  function client(): ReturnType<typeof request.agent> {
    return request.agent(app.getHttpServer()).set('Origin', ORIGIN);
  }

  async function signUp(
    email: string,
    agent = client(),
  ): Promise<ReturnType<typeof request.agent>> {
    await agent
      .post('/auth/sign-up/email')
      .send({ email, password: PASSWORD, name: '' })
      .expect(200);
    return agent;
  }

  describe('sign-up with email', () => {
    it('creates an unverified account with a UUID and sends the verification email', async () => {
      const email = newEmail();
      const response = await client()
        .post('/auth/sign-up/email')
        .send({ email, password: PASSWORD, name: '' })
        .expect(200);

      const body = response.body as {
        user: { id: string; email: string; emailVerified: boolean };
      };
      expect(body.user.email).toBe(email);
      expect(body.user.emailVerified).toBe(false);
      expect(body.user.id).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/,
      );
      expect(JSON.stringify(body)).not.toContain(PASSWORD);

      const sent = emails.lastTo(email);
      expect(sent?.subject).toContain('Confirma tu correo');
      expect(linkIn(sent).pathname).toBe('/auth/verify-email');
    });

    it('refuses a password shorter than 10 characters', async () => {
      const response = await client()
        .post('/auth/sign-up/email')
        .send({ email: newEmail(), password: '123456789', name: '' });
      expect(response.status).toBe(400);
    });

    it('refuses a password longer than 128 characters', async () => {
      const response = await client()
        .post('/auth/sign-up/email')
        .send({ email: newEmail(), password: 'a'.repeat(129), name: '' });
      expect(response.status).toBe(400);
    });

    it('refuses an email that already has an account', async () => {
      const email = newEmail();
      await signUp(email);
      const response = await client()
        .post('/auth/sign-up/email')
        .send({ email, password: PASSWORD, name: '' });
      expect(response.status).toBeGreaterThanOrEqual(400);
      expect(response.status).toBeLessThan(500);
    });
  });

  describe('sign-in with email', () => {
    it('lets an unverified account sign in and see its own session', async () => {
      const email = newEmail();
      await signUp(email);

      const agent = client();
      await agent
        .post('/auth/sign-in/email')
        .send({ email, password: PASSWORD })
        .expect(200);
      const session = await agent.get('/auth/get-session').expect(200);
      expect((session.body as { user: { email: string } }).user.email).toBe(
        email,
      );
    });

    it('answers 401 to a wrong password and opens no session', async () => {
      const email = newEmail();
      await signUp(email);

      const agent = client();
      await agent
        .post('/auth/sign-in/email')
        .send({ email, password: 'wrong-password-1' })
        .expect(401);
      const session = await agent.get('/auth/get-session').expect(200);
      expect(session.body).toBeNull();
    });

    it('answers 401 to an unknown email, the same as a wrong password', async () => {
      await client()
        .post('/auth/sign-in/email')
        .send({ email: newEmail(), password: PASSWORD })
        .expect(401);
    });
  });

  describe('sessions are per account', () => {
    it('shows each client only its own account', async () => {
      const ana = newEmail();
      const beto = newEmail();
      const anaAgent = await signUp(ana);
      const betoAgent = await signUp(beto);

      const anaSession = await anaAgent.get('/auth/get-session').expect(200);
      const betoSession = await betoAgent.get('/auth/get-session').expect(200);
      expect((anaSession.body as { user: { email: string } }).user.email).toBe(
        ana,
      );
      expect((betoSession.body as { user: { email: string } }).user.email).toBe(
        beto,
      );
    });

    it('has no session without a cookie', async () => {
      const response = await client().get('/auth/get-session').expect(200);
      expect(response.body).toBeNull();
    });

    it('ends the session on sign-out', async () => {
      const agent = await signUp(newEmail());
      await agent.post('/auth/sign-out').send({}).expect(200);
      const session = await agent.get('/auth/get-session').expect(200);
      expect(session.body).toBeNull();
    });
  });

  describe('email verification', () => {
    it('marks the account verified with the emailed link', async () => {
      const email = newEmail();
      const agent = await signUp(email);
      const link = linkIn(emails.lastTo(email));

      // The link sends the person on to its callbackURL ("/" when the app
      // sets none at sign-up).
      const verified = await client()
        .get(`${link.pathname}${link.search}`)
        .expect(302);
      expect(verified.headers.location).toBe('/');

      const session = await agent.get('/auth/get-session').expect(200);
      expect(
        (session.body as { user: { emailVerified: boolean } }).user
          .emailVerified,
      ).toBe(true);
    });

    it('refuses a forged token', async () => {
      const response = await client().get(
        '/auth/verify-email?token=not-a-real-token',
      );
      expect(response.status).toBeGreaterThanOrEqual(400);
    });
  });

  describe('password recovery', () => {
    async function requestReset(email: string): Promise<void> {
      await client()
        .post('/auth/request-password-reset')
        .send({ email, redirectTo: '/reset-password' })
        .expect(200);
    }

    function resetToken(email: string): string {
      const sent = emails.lastTo(email);
      expect(sent?.subject).toContain('Cambia tu contraseña');
      const token = linkIn(sent).pathname.split('/').at(-1);
      if (!token) throw new Error('El enlace no trae token');
      return token;
    }

    it('answers 200 to an unknown email and sends nothing', async () => {
      const email = newEmail();
      await requestReset(email);
      expect(emails.lastTo(email)).toBeUndefined();
    });

    it('answers the same body to a known and an unknown email', async () => {
      const known = newEmail();
      await signUp(known);
      const a = await client()
        .post('/auth/request-password-reset')
        .send({ email: known, redirectTo: '/reset-password' });
      const b = await client()
        .post('/auth/request-password-reset')
        .send({ email: newEmail(), redirectTo: '/reset-password' });
      expect(a.status).toBe(200);
      expect(b.status).toBe(200);
      expect(a.body).toStrictEqual(b.body);
    });

    it('changes the password with the emailed token, once', async () => {
      const email = newEmail();
      await signUp(email);
      await requestReset(email);
      const token = resetToken(email);
      const newPassword = 'new-password-22';

      await client()
        .post('/auth/reset-password')
        .send({ token, newPassword })
        .expect(200);

      await client()
        .post('/auth/sign-in/email')
        .send({ email, password: PASSWORD })
        .expect(401);
      await client()
        .post('/auth/sign-in/email')
        .send({ email, password: newPassword })
        .expect(200);

      const reuse = await client()
        .post('/auth/reset-password')
        .send({ token, newPassword: 'third-password-3' });
      expect(reuse.status).toBe(400);
    });

    it("cannot use one account's token on another account", async () => {
      const ana = newEmail();
      const beto = newEmail();
      await signUp(ana);
      await signUp(beto);
      await requestReset(ana);
      const anaToken = resetToken(ana);

      await client()
        .post('/auth/reset-password')
        .send({ token: anaToken, newPassword: 'taken-over-44' })
        .expect(200);

      // The token only ever changed Ana's password; Beto's still works.
      await client()
        .post('/auth/sign-in/email')
        .send({ email: beto, password: PASSWORD })
        .expect(200);
      await client()
        .post('/auth/sign-in/email')
        .send({ email: beto, password: 'taken-over-44' })
        .expect(401);
    });

    it('refuses a new password shorter than 10 characters', async () => {
      const email = newEmail();
      await signUp(email);
      await requestReset(email);
      const response = await client()
        .post('/auth/reset-password')
        .send({ token: resetToken(email), newPassword: 'short' });
      expect(response.status).toBe(400);
    });
  });

  describe('routes outside the contract', () => {
    it.each([
      '/auth/delete-user',
      '/auth/update-user',
      '/auth/change-email',
      '/auth/change-password',
      '/auth/list-sessions',
      '/auth/revoke-sessions',
      '/auth/update-session',
      '/auth/list-accounts',
      '/auth/link-social',
      '/auth/get-access-token',
    ])('%s does not exist, even with a session', async (path) => {
      const agent = await signUp(newEmail());
      const response = await agent
        .post(path)
        .send({ name: 'x', newEmail: newEmail() });
      expect(response.status).toBe(404);
    });
  });

  it('keeps the auth routes out of openapi.json', async () => {
    const { buildOpenApiDocument } =
      await import('../src/shared/presentation/openapi.js');
    const paths = Object.keys(buildOpenApiDocument(app).paths);
    expect(paths.some((path) => path.startsWith('/auth'))).toBe(false);
  });
});

describe('Better Auth when the email provider fails (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const failing: EmailSender = {
      send: () => Promise.reject(new Error('provider down')),
    };
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(EMAIL_SENDER)
      .useValue(failing)
      .compile();
    const nestApp = moduleRef.createNestApplication<NestExpressApplication>();
    // The failure is expected here; keep its error log out of the output.
    nestApp.useLogger(false);
    configureApp(nestApp);
    await nestApp.init();
    app = nestApp;
  });

  afterAll(async () => {
    await app.close();
  });

  it('still creates the account and answers password reset with 200', async () => {
    const email = newEmail();
    await request(app.getHttpServer())
      .post('/auth/sign-up/email')
      .set('Origin', ORIGIN)
      .send({ email, password: PASSWORD, name: '' })
      .expect(200);
    await request(app.getHttpServer())
      .post('/auth/request-password-reset')
      .set('Origin', ORIGIN)
      .send({ email, redirectTo: '/reset-password' })
      .expect(200);
  });
});
