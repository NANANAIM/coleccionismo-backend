import { existsSync } from 'node:fs';

/**
 * Loads .env into process.env when the file exists (local development).
 * In Railway and CI the variables come from the environment, with no file.
 * Variables already set in the environment are not overwritten.
 */
export function loadEnvFile(path = '.env'): void {
  if (existsSync(path)) {
    process.loadEnvFile(path);
  }
}
