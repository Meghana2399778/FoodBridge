import FoodDonation from "../models/FoodDonation.js";
import User from "../models/User.js";
import Organization from "../models/Organization.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ngoTypeFilter } from "../middleware/ngoApprovalMiddleware.js";

const DELIVERED_STATUSES = ["distributed"]; // successfully delivered/completed donations only
const ACTIVE_STATUSES = ["available", "announced"]; // donation opportunities still open

function round2(n) {
  return Math.round((Number(n) + Number.EPSILON) * 100) / 100;
}

export const getImpact = asyncHandler(async (req, res) => {
  const role = req.user.role;
  const userId = req.user._id;
  const now = new Date();

  const approvedNgosPromise = Organization.countDocuments({
    $and: [
      ngoTypeFilter(),
      { $or: [{ approvalStatus: "approved" }, { approvalStatus: { $exists: false }, verified: true }] }
    ]
  });

  const base = async () => {
    const [deliveredAgg, active, expired, donors, verifiedNgos, organisations] = await Promise.all([
      FoodDonation.aggregate([
        { $match: { status: { $in: DELIVERED_STATUSES } } },
        { $group: { _id: null, count: { $sum: 1 }, quantity: { $sum: { $ifNull: ["$quantity", 0] } }, servings: { $sum: { $ifNull: ["$servings", 0] } } } }
      ]),
      FoodDonation.countDocuments({ status: { $in: ACTIVE_STATUSES }, safeUntil: { $gt: now } }),
      FoodDonation.countDocuments({ $or: [{ status: "expired" }, { status: { $in: ACTIVE_STATUSES }, safeUntil: { $lte: now } }] }),
      User.countDocuments({ role: "donor", isActive: true }),
      approvedNgosPromise,
      Organization.countDocuments({ type: "organisation" })
    ]);
    const delivered = deliveredAgg[0] || {};
    return {
      completedDonations: delivered.count || 0,
      mealsRescued: round2(delivered.servings || 0),
      quantityRescued: round2(delivered.quantity || 0),
      activeDonations: active || 0,
      expiredDonations: expired || 0,
      donors: donors || 0,
      verifiedNgos: verifiedNgos || 0,
      recipientOrgs: organisations || 0,
      wasteAvoidedKg: round2(delivered.quantity || 0)
    };
  };

  if (role === "admin") return res.json({ impact: await base() });

  if (role === "donor") {
    const [total, deliveredAgg, active] = await Promise.all([
      FoodDonation.countDocuments({ donor: userId }),
      FoodDonation.aggregate([
        { $match: { donor: userId, status: { $in: DELIVERED_STATUSES } } },
        { $group: { _id: null, count: { $sum: 1 }, quantity: { $sum: { $ifNull: ["$quantity", 0] } }, servings: { $sum: { $ifNull: ["$servings", 0] } } } }
      ]),
      FoodDonation.countDocuments({ donor: userId, status: { $in: [...ACTIVE_STATUSES, "accepted", "picked_up", "partially_distributed"] } })
    ]);
    const delivered = deliveredAgg[0] || {};
    return res.json({
      impact: {
        myDonations: total || 0,
        completedDonations: delivered.count || 0,
        activeDonations: active || 0,
        quantityRescued: round2(delivered.quantity || 0),
        mealsRescued: round2(delivered.servings || 0),
        wasteAvoidedKg: round2(delivered.quantity || 0)
      }
    });
  }

  if (role === "ngo") {
    const org = await Organization.findOne({ user: userId, $or: [{ type: "ngo" }, { type: { $exists: false } }] });
    const verifiedNgos = await approvedNgosPromise;
    if (!org) {
      return res.json({
        impact: {
          completedDonations: 0,
          mealsRescued: 0,
          quantityRescued: 0,
          activeDonations: 0,
          verifiedNgos: verifiedNgos || 0
        }
      });
    }
    const [deliveredAgg, activeDonations] = await Promise.all([
      FoodDonation.aggregate([
        { $match: { reservedBy: org._id, status: { $in: DELIVERED_STATUSES } } },
        { $group: { _id: null, count: { $sum: 1 }, quantity: { $sum: { $ifNull: ["$quantity", 0] } }, servings: { $sum: { $ifNull: ["$servings", 0] } } } }
      ]),
      FoodDonation.countDocuments({ status: { $in: ACTIVE_STATUSES }, safeUntil: { $gt: now } })
    ]);
    const delivered = deliveredAgg[0] || {};
    return res.json({
      impact: {
        completedDonations: delivered.count || 0,
        mealsRescued: round2(delivered.servings || 0),
        quantityRescued: round2(delivered.quantity || 0),
        activeDonations: activeDonations || 0,
        verifiedNgos: verifiedNgos || 0
      }
    });
  }

  if (role === "organisation") {
    const org = await Organization.findOne({ user: userId, type: "organisation" });
    if (!org) return res.json({ impact: { received: 0, pendingConfirmations: 0, mealsRescued: 0 } });
    const donations = await FoodDonation.find({ "distributions.organisation": org._id }, { distributions: 1 });
    let received = 0, pending = 0, meals = 0;
    for (const d of donations) for (const dist of d.distributions) if (String(dist.organisation) === String(org._id)) { if (dist.receivedConfirmedAt) received++; else pending++; meals += Number(dist.quantity || 0); }
    return res.json({ impact: { received, pendingConfirmations: pending, mealsRescued: round2(meals) } });
  }

  return res.json({ impact: await base() });
});
