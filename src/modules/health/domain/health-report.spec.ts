import { evaluateHealth } from './health-report.js';

describe('evaluateHealth', () => {
  it('is ok when the database is up', () => {
    expect(evaluateHealth('up')).toEqual({ status: 'ok', database: 'up' });
  });

  it('is error when the database is down', () => {
    expect(evaluateHealth('down')).toEqual({
      status: 'error',
      database: 'down',
    });
  });
});
