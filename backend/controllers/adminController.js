import User from "../models/User.js";
import Organization from "../models/Organization.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ngoTypeFilter, organizationStatus } from "../middleware/ngoApprovalMiddleware.js";
import { notify } from "../services/notificationService.js";

export const listUsers = asyncHandler(async (_req, res) => {
  const users = await User.find().select("-password").sort({ createdAt: -1 }).limit(200);
  res.json({ users });
});

function presentOrganization(organization) {
  const user = organization.user || {};
  return {
    id: organization._id,
    _id: organization._id,
    userId: user._id || organization.user,
    type: organization.type || "ngo",
    name: organization.name,
    description: organization.description || "",
    address: organization.address,
    registrationNumber: organization.registrationNumber || "",
    approvalStatus: organizationStatus(organization),
    rejectionReason: organization.rejectionReason || "",
    reviewedAt: organization.reviewedAt || null,
    createdAt: organization.createdAt,
    updatedAt: organization.updatedAt,
    contact: {
      name: user.name || "",
      email: user.email || "",
      phone: user.phone || ""
    }
  };
}

export const listNgos = asyncHandler(async (req, res) => {
  const { status } = req.query;
  if (status && !["all", "pending", "approved", "rejected"].includes(status)) return res.status(400).json({ message: "Invalid status filter" });
  const organizations = await Organization.find(ngoTypeFilter()).populate("user", "name email phone").sort({ createdAt: -1 });
  const ngos = organizations.map(presentOrganization);
  const counts = {
    all: ngos.length,
    pending: ngos.filter(o => o.approvalStatus === "pending").length,
    approved: ngos.filter(o => o.approvalStatus === "approved").length,
    rejected: ngos.filter(o => o.approvalStatus === "rejected").length
  };
  res.json({ ngos: status && status !== "all" ? ngos.filter(o => o.approvalStatus === status) : ngos, counts });
});

export const reviewOrganization = asyncHandler(async (req, res) => {
  const status = String(req.body.status || "").toLowerCase();
  if (!["approved", "rejected", "pending"].includes(status)) return res.status(400).json({ message: "Status must be approved, rejected or pending" });
  const organization = await Organization.findOneAndUpdate(
    { _id: req.params.id, ...ngoTypeFilter() },
    {
      $set: {
        approvalStatus: status,
        verified: status === "approved",
        rejectionReason: status === "rejected" ? String(req.body.reason || "").trim().slice(0, 500) : "",
        reviewedAt: new Date()
      }
    },
    { new: true }
  ).populate("user", "name email phone");
  if (!organization) return res.status(404).json({ message: "Organization not found" });
  if (organization.user) {
    const message = status === "approved" ? "Your NGO registration was approved. You can now use NGO features and accept donations."
      : status === "rejected" ? `Your NGO registration was rejected.${organization.rejectionReason ? ` Reason: ${organization.rejectionReason}` : ""}`
        : "Your NGO registration was reset to pending review.";
    await notify(organization.user, `NGO registration ${status}`, message, "general", organization._id);
  }
  res.json({ organization: presentOrganization(organization) });
});

export const verifyOrganization = asyncHandler(async (req, res) => {
  const status = req.body.verified === false ? "pending" : "approved";
  const organization = await Organization.findOneAndUpdate(
    { _id: req.params.id, ...ngoTypeFilter() },
    { $set: { approvalStatus: status, verified: status === "approved", rejectionReason: "", reviewedAt: new Date() } },
    { new: true }
  ).populate("user", "name email phone");
  if (!organization) return res.status(404).json({ message: "Organization not found" });
  res.json({ organization: presentOrganization(organization) });
});

export const setUserActive = asyncHandler(async (req, res) => {
  const user = await User.findByIdAndUpdate(req.params.id, { isActive: Boolean(req.body.isActive) }, { new: true }).select("-password");
  if (!user) return res.status(404).json({ message: "User not found" });
  res.json({ user });
});
