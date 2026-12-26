"use strict";

// Share a pending PING so stalled Redis connections cannot build a queue of probes.
function createHealthController(redis, timeoutMs = 1000) {
  let pending;
  async function checkRedis() {
    if (redis.status !== "ready") return false;
    if (!pending) {
      let timer;
      const ping = Promise.resolve()
        .then(() => redis.ping())
        .then(reply => reply === "PONG", () => false)
        .finally(() => {
          clearTimeout(timer);
          pending = undefined;
        });
      const timeout = new Promise(resolve => {
        timer = setTimeout(() => resolve(false), timeoutMs);
      });
      // After a timeout, report unhealthy until the outstanding command settles.
      pending = Promise.race([ping, timeout]);
    }
    return pending;
  }

  return async function healthController(req, res) {
    const healthy = await checkRedis();
    res.set("Cache-Control", "no-store");
    return res.status(healthy ? 200 : 503).json({
      status: healthy ? "healthy" : "unhealthy",
      redis: healthy ? "connected" : "disconnected",
      uptime: Math.floor(process.uptime()),
      timestamp: new Date().toISOString()
    });
  };
}

module.exports = createHealthController;
