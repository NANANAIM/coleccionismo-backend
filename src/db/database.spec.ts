import { createPool } from './database.js';

describe('createPool', () => {
  it('does not crash the process when an idle connection is dropped', async () => {
    const pool = createPool('postgres://u:p@localhost:5433/db');
    try {
      // pg emits 'error' on the pool when the server closes an idle client
      // (restart, failover, pg_terminate_backend). Unhandled, Node exits.
      expect(() =>
        pool.emit('error', new Error('terminating connection')),
      ).not.toThrow();
    } finally {
      await pool.end();
    }
  });
});
