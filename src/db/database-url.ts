/**
 * Reads and validates the PostgreSQL connection string from the environment.
 * The error message never includes the URL, because it carries the password.
 */
export function readDatabaseUrl(
  env: Readonly<Record<string, string | undefined>>,
): string {
  const url = env.DATABASE_URL?.trim();
  if (!url) {
    throw new Error(
      'DATABASE_URL no está definida. Copia .env.example a .env o define la variable.',
    );
  }
  if (!/^postgres(ql)?:\/\//.test(url)) {
    throw new Error(
      'DATABASE_URL debe empezar por postgres:// o postgresql://.',
    );
  }
  return url;
}
