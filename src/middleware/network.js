'use strict';

/**
 * Simulates realistic network conditions for assessment testing.
 *
 * Query params (per-request overrides):
 *   ?_delay=<ms>       Force a specific delay in milliseconds
 *   ?_fail=true        Force a 503 failure on this request
 *   ?_slow=true        Force a 2000 ms delay (simulate slow network)
 *
 * Environment variables (global defaults):
 *   NETWORK_DELAY_MIN    Min random delay in ms    (default 80)
 *   NETWORK_DELAY_MAX    Max random delay in ms    (default 350)
 *   NETWORK_FAIL_RATE    0.0 – 1.0 failure rate   (default 0.0)
 *                        Set to 0.15 to fail ~15% of requests
 */
function simulateNetwork(req, res, next) {
  // ── Forced failure ─────────────────────────────────────────────────────────
  if (req.query._fail === 'true') {
    return setTimeout(() => {
      res.status(503).json({
        error: 'Service temporarily unavailable',
        code:  'FORCED_FAILURE',
        hint:  'This failure was triggered by ?_fail=true for testing purposes.',
      });
    }, 200);
  }

  // ── Random failure (configurable rate) ────────────────────────────────────
  const failRate = parseFloat(process.env.NETWORK_FAIL_RATE || '0');
  if (failRate > 0 && Math.random() < failRate) {
    return setTimeout(() => {
      res.status(503).json({
        error: 'Service temporarily unavailable',
        code:  'RANDOM_FAILURE',
        hint:  `Simulated failure. Server NETWORK_FAIL_RATE=${failRate}`,
      });
    }, 150);
  }

  // ── Forced slow mode ──────────────────────────────────────────────────────
  if (req.query._slow === 'true') {
    return setTimeout(next, 2000);
  }

  // ── Specific delay override ───────────────────────────────────────────────
  const forced = parseInt(req.query._delay, 10);
  if (!isNaN(forced) && forced >= 0) {
    return setTimeout(next, Math.min(forced, 10000));
  }

  // ── Default random delay ──────────────────────────────────────────────────
  const min   = parseInt(process.env.NETWORK_DELAY_MIN || '80',  10);
  const max   = parseInt(process.env.NETWORK_DELAY_MAX || '350', 10);
  const delay = Math.floor(Math.random() * (max - min + 1)) + min;
  setTimeout(next, delay);
}

module.exports = { simulateNetwork };
