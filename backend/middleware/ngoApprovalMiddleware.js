import Organization from "../models/Organization.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export function ngoTypeFilter() {
  return { $or: [{ type: "ngo" }, { type: { $exists: false } }] };
}

export function ngoApprovalFilter(userId) {
  return { user: userId, ...ngoTypeFilter() };
}

export function organizationStatus(organization) {
  if (!organization) return "none";
  if (organization.approvalStatus === "approved" || (!organization.approvalStatus && organization.verified)) return "approved";
  if (organization.approvalStatus === "rejected") return "rejected";
  return "pending";
}

export const requireApprovedNgo = asyncHandler(async function (req, res, next) {
  if (req.user.role !== "ngo") return next();
  const org = await Organization.findOne(ngoApprovalFilter(req.user._id));
  const status = organizationStatus(org);
  if (status === "approved") {
    req.organization = org;
    return next();
  }
  if (status === "rejected") return res.status(403).json({ code: "NGO_REJECTED", message: "Your NGO registration was rejected. Contact an administrator for details." });
  if (status === "pending") return res.status(403).json({ code: "NGO_NOT_APPROVED", message: "Your NGO registration is awaiting admin approval." });
  return res.status(403).json({ code: "NGO_PROFILE_REQUIRED", message: "An NGO profile is required before using NGO features." });
});
