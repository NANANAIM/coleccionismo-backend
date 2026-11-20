/** Checks that the database answers. Rejects when it does not. */
export interface DatabasePing {
  ping(): Promise<void>;
}

export const DATABASE_PING = Symbol('DATABASE_PING');
