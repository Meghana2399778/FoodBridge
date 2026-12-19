import Organization from "../models/Organization.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { organizationStatus } from "../middleware/ngoApprovalMiddleware.js";

function parseCoords(coordinates) {
  if (!Array.isArray(coordinates) || coordinates.length !== 2) return null;
  const lng = Number(coordinates[0]); const lat = Number(coordinates[1]);
  if (!Number.isFinite(lng) || !Number.isFinite(lat) || lng < -180 || lng > 180 || lat < -90 || lat > 90) return null;
  return [lng, lat];
}

export const createOrUpdateOrganization = asyncHandler(async (req, res) => {
  if (!["ngo", "organisation"].includes(req.user.role)) return res.status(403).json({ message: "Only NGO or organisation accounts can create an organization profile" });
  const { name, address, coordinates } = req.body;
  const coords = parseCoords(coordinates);
  if (!name || !address || !coords) return res.status(400).json({ message: "Name, address and valid [longitude, latitude] coordinates are required" });
  const existing = await Organization.findOne({ user: req.user._id });
  const resubmitting = existing && (existing.approvalStatus === "rejected" || (!existing.approvalStatus && !existing.verified && existing.rejectionReason));
  const approvalFields = !existing || resubmitting
    ? { approvalStatus: "pending", verified: false, rejectionReason: "", reviewedAt: null }
    : {};
  const org = await Organization.findOneAndUpdate(
    { user: req.user._id },
    { $set: {
      type: req.user.role,
      name: String(name).trim(),
      address: String(address).trim(),
      location: { type: "Point", coordinates: coords },
      registrationNumber: String(req.body.registrationNumber || "").trim(),
      description: String(req.body.description || "").trim(),
      foodNeeds: String(req.body.foodNeeds || "").trim(),
      capacity: String(req.body.capacity || "").trim(),
      ...approvalFields
    } },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
  );
  res.json({ organization: org });
});

export const getMyOrganization = asyncHandler(async (req, res) => {
  const organization = await Organization.findOne({ user: req.user._id });
  res.json({ organization, approvalStatus: organizationStatus(organization), rejectionReason: organization?.rejectionReason || "" });
});
