import { processExpiryAlerts } from "../services/expiryService.js";

/**
 * Run periodically. Marks expired donations and generates expiry notifications.
 */
export async function runExpiryJob() {
  return processExpiryAlerts(new Date());
}

// Backward-compatible named export used by server.js
export async function expireAvailableDonations() {
  const result = await runExpiryJob();
  return result.expiredCount;
}
