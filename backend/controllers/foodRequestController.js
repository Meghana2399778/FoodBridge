import Organization from "../models/Organization.js";
import FoodRequest from "../models/FoodRequest.js";
import { asyncHandler } from "../utils/asyncHandler.js";

async function getMyOrganisation(userId) {
  return Organization.findOne({ user: userId, type: "organisation" });
}

export const createFoodRequest = asyncHandler(async (req, res) => {
  const org = await getMyOrganisation(req.user._id);
  if (!org) return res.status(400).json({ message: "Complete your organization profile before requesting food." });
  const qty = String(req.body.requiredFoodQuantity || "").trim();
  if (!qty) return res.status(400).json({ message: "Required food quantity is required." });

  const request = await FoodRequest.create({
    requester: req.user._id,
    organization: org._id,
    organizationName: org.name,
    organizationAddress: org.address,
    requiredFoodQuantity: qty,
    status: "pending"
  });
  res.status(201).json({ request });
});

export const listMyFoodRequests = asyncHandler(async (req, res) => {
  const requests = await FoodRequest.find({ requester: req.user._id }).sort({ createdAt: -1 });
  res.json({ requests });
});

export const cancelFoodRequest = asyncHandler(async (req, res) => {
  const request = await FoodRequest.findOne({ _id: req.params.id, requester: req.user._id });
  if (!request) return res.status(404).json({ message: "Food request not found" });
  if (request.status !== "pending") return res.status(400).json({ message: "Only pending requests can be cancelled." });
  request.status = "cancelled";
  await request.save();
  res.json({ request });
});
