import FoodDonation from "../models/FoodDonation.js";
import Organization from "../models/Organization.js";
import DonationRequest from "../models/DonationRequest.js";
import PickupTask from "../models/PickupTask.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { notify } from "../services/notificationService.js";

async function getMyOrg(userId, type) {
  const filter = { user: userId };
  if (type) filter.$or = [{ type }, ...(type === "ngo" ? [{ type: { $exists: false } }] : [])];
  return Organization.findOne(filter);
}

export const createRequest = asyncHandler(async (req, res) => {
  const org = await getMyOrg(req.user._id, "ngo");
  if (!org) return res.status(403).json({ message: "An NGO profile is required before accepting donations" });
  const donation = await FoodDonation.findOneAndUpdate(
    { _id: req.body.donationId, status: "available", safeUntil: { $gt: new Date() } },
    { $set: { status: "accepted", reservedBy: org._id, acceptedAt: new Date() } },
    { new: true }
  );
  if (!donation) return res.status(409).json({ message: "Donation is no longer available or has expired" });
  try {
    const request = await DonationRequest.create({ donation: donation._id, ngo: org._id, message: req.body.message || "", status: "accepted" });
    await notify(donation.donor, "Donation accepted", `${org.name} accepted "${donation.title}" and will coordinate pickup.`, "reservation", donation._id);
    res.status(201).json({ request });
  } catch (err) {
    await FoodDonation.updateOne({ _id: donation._id, status: "accepted", reservedBy: org._id }, { $set: { status: "available", reservedBy: null, acceptedAt: null } });
    if (err.code === 11000) return res.status(409).json({ message: "This donation has already been accepted" });
    throw err;
  }
});

export const listRequests = asyncHandler(async (req, res) => {
  let filter = {};
  if (req.user.role === "ngo") {
    const org = await getMyOrg(req.user._id, "ngo");
    if (!org) return res.json({ requests: [] });
    filter.ngo = org._id;
  } else if (req.user.role === "donor") {
    const donations = await FoodDonation.find({ donor: req.user._id }).select("_id");
    filter.donation = { $in: donations.map(d => d._id) };
  }
  const requests = await DonationRequest.find(filter)
    .populate({ path: "donation", populate: [{ path: "donor", select: "name phone email" }, { path: "distributions.organisation", select: "name address" }] })
    .populate("ngo", "name address phone")
    .sort({ createdAt: -1 });
  res.json({ requests });
});

export const updateRequest = asyncHandler(async (req, res) => {
  const request = await DonationRequest.findById(req.params.id).populate("donation");
  if (!request) return res.status(404).json({ message: "Request not found" });
  const donation = request.donation;
  if (req.user.role === "donor" && String(donation.donor) !== String(req.user._id)) return res.status(403).json({ message: "Not your donation" });
  if (req.user.role === "ngo") {
    const org = await getMyOrg(req.user._id, "ngo");
    if (!org || String(request.ngo) !== String(org._id)) return res.status(403).json({ message: "Not your request" });
  }
  const action = req.body.action;
  if (action === "cancel" && request.status !== "completed") {
    const activePickup = await PickupTask.findOne({ request: request._id, status: "collected" });
    if (activePickup) return res.status(409).json({ message: "Cannot cancel after collection has been recorded" });
    await PickupTask.updateMany({ request: request._id, status: "scheduled" }, { $set: { status: "cancelled" } });
    request.status = "cancelled";
    await FoodDonation.updateOne({ _id: donation._id, status: "accepted" }, { $set: { status: "available", reservedBy: null, acceptedAt: null, scheduledPickupAt: null } });
    await notify(req.user.role === "donor" ? (await Organization.findById(request.ngo))?.user : donation.donor, "Reservation cancelled", `"${donation.title}" reservation was cancelled.`, "reservation", donation._id);
  } else if (action === "complete" && req.user.role === "ngo") {
    if (!["picked_up", "partially_distributed", "distributed"].includes(donation.status)) {
      return res.status(400).json({ message: "Donation must be collected and distribution recorded before completion" });
    }
    request.status = "completed";
    donation.status = "distributed";
    donation.actualDeliveredAt = donation.actualDeliveredAt || new Date();
    await donation.save();
  } else {
    return res.status(400).json({ message: "Unsupported action or invalid workflow state" });
  }
  await request.save();
  res.json({ request });
});

export const distributeDonation = asyncHandler(async (req, res) => {
  const org = await getMyOrg(req.user._id, "ngo");
  if (!org) return res.status(403).json({ message: "NGO profile required" });
  const request = await DonationRequest.findById(req.params.id).populate("donation");
  if (!request || String(request.ngo) !== String(org._id)) return res.status(404).json({ message: "Reservation not found" });
  const donation = await FoodDonation.findById(request.donation._id);
  if (!donation) return res.status(404).json({ message: "Donation not found" });
  if (!["picked_up", "partially_distributed", "distributed"].includes(donation.status)) {
    return res.status(400).json({ message: "Collect the donation before recording distribution" });
  }
  const recipientOrg = await Organization.findOne({ _id: req.body.recipientOrgId, type: "organisation" });
  if (!recipientOrg) return res.status(400).json({ message: "Select a valid organisation" });
  const qty = Number(req.body.quantity);
  if (!Number.isFinite(qty) || qty <= 0) return res.status(400).json({ message: "Distribution quantity must be greater than 0" });
  const already = (donation.distributions || []).reduce((s, d) => s + (Number(d.quantity) || 0), 0);
  const target = Number(donation.servings) > 0 ? Number(donation.servings) : Number(donation.quantity);
  if (already + qty > target + 0.0001) {
    return res.status(400).json({ message: `Distribution quantity exceeds the tracked total (${target} ${donation.servings ? "servings" : donation.unit})` });
  }
  donation.distributions.push({
    organisation: recipientOrg._id,
    quantity: qty,
    unit: req.body.unit || (donation.servings ? "servings" : donation.unit),
    notes: String(req.body.notes || "").trim(),
    distributedAt: req.body.distributedAt ? new Date(req.body.distributedAt) : new Date()
  });
  const totalDistributed = donation.distributions.reduce((s, d) => s + (Number(d.quantity) || 0), 0);
  donation.status = totalDistributed >= target ? "distributed" : "partially_distributed";
  if (donation.status === "distributed") donation.actualDeliveredAt = donation.actualDeliveredAt || new Date();
  await donation.save();
  await notify(recipientOrg.user, "Food distribution recorded", `${org.name} recorded a distribution for "${donation.title}". Please confirm receipt.`, "distribution", donation._id);
  res.status(201).json({ donation });
});
