import FoodDonation from "../models/FoodDonation.js";
import User from "../models/User.js";
import Notification from "../models/Notification.js";
import { notify } from "./notificationService.js";

// Configurable warning windows (hours). Can be moved to env later.
export const EXPIRY_WARNING_HOURS = 24;
export const EXPIRY_URGENT_HOURS = 6;

function hoursLeft(safeUntil, now = new Date()) {
  return (new Date(safeUntil).getTime() - now.getTime()) / (1000 * 60 * 60);
}

export function isExpiredDonation(donation, now = new Date()) {
  if (!donation?.safeUntil) return false;
  return new Date(donation.safeUntil).getTime() <= now.getTime();
}

export async function markExpiredDonations(now = new Date()) {
  // Only donations that are not completed/delivered/cancelled/rejected should auto-expire.
  const result = await FoodDonation.updateMany(
    {
      status: { $in: ["available", "announced", "accepted", "picked_up"] },
      safeUntil: { $lte: now }
    },
    { $set: { status: "expired" } }
  );
  return result.modifiedCount || 0;
}

async function hasNotification(userId, relatedId, type) {
  return Notification.exists({ user: userId, relatedId, type });
}

async function createExpiryNotification(userId, donation, type, title, message) {
  if (!userId) return false;
  const exists = await hasNotification(userId, donation._id, type);
  if (exists) return false;
  await notify(userId, title, message, type, donation._id);
  return true;
}

function formatRemaining(ms) {
  const totalMin = Math.max(0, Math.round(ms / 60000));
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  if (h <= 0) return `${m} min`;
  if (m === 0) return `${h} hr`;
  return `${h} hr ${m} min`;
}

export async function processExpiryAlerts(now = new Date()) {
  const expiredCount = await markExpiredDonations(now);

  // Donations still active (not delivered/cancelled/rejected/expired) approaching expiry
  const windowEnd = new Date(now.getTime() + EXPIRY_WARNING_HOURS * 60 * 60 * 1000);
  const candidates = await FoodDonation.find({
    status: { $in: ["available", "announced", "accepted", "picked_up", "partially_distributed"] },
    safeUntil: { $gt: now, $lte: windowEnd }
  }).select("_id title safeUntil donor status quantity unit");

  // Notify all active NGOs and donors of the affected donations.
  // (NGOs need to see what is expiring soon so they can collect; donors need to know their food is at risk.)
  const activeNgos = await User.find({ role: "ngo", isActive: true }).select("_id");

  let created = 0;
  for (const donation of candidates) {
    const hrs = hoursLeft(donation.safeUntil, now);
    const urgent = hrs <= EXPIRY_URGENT_HOURS;
    const type = urgent ? "expiry_urgent" : "expiry_warning";
    const remaining = formatRemaining(new Date(donation.safeUntil).getTime() - now.getTime());
    const label = urgent ? "Urgent: food expiring very soon" : "Food expiring soon";
    const ngoMsg = `"${donation.title}" (${donation.quantity} ${donation.unit}) expires in ${remaining}. Please collect it as soon as possible.`;
    const donorMsg = `Your donation "${donation.title}" expires in ${remaining}. ${donation.status === "available" || donation.status === "announced" ? "No NGO has collected it yet." : "Please coordinate pickup urgently."}`;

    // Donor notification
    if (await createExpiryNotification(donation.donor, donation, type, label, donorMsg)) created++;

    // NGO notifications (only for donations that are still available/announced/accepted for pickup - actionable)
    if (["available", "announced", "accepted", "picked_up", "partially_distributed"].includes(donation.status)) {
      for (const ngo of activeNgos) {
        if (await createExpiryNotification(ngo._id, donation, type, label, ngoMsg)) created++;
      }
    }
  }

  // Notify donors when their donation became expired (one-time)
  const justExpired = await FoodDonation.find({
    status: "expired",
    safeUntil: { $lte: now, $gt: new Date(now.getTime() - 24 * 60 * 60 * 1000) }
  }).select("_id title donor");
  for (const donation of justExpired) {
    const msg = `Your donation "${donation.title}" has expired and is no longer available for rescue.`;
    if (await createExpiryNotification(donation.donor, donation, "expiry_expired", "Donation expired", msg)) created++;
  }

  return { expiredCount, notificationsCreated: created };
}
