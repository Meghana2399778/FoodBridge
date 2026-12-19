import PickupTask from "../models/PickupTask.js";
import Organization from "../models/Organization.js";
import DonationRequest from "../models/DonationRequest.js";
import FoodDonation from "../models/FoodDonation.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { notify } from "../services/notificationService.js";

function ngoFilter(userId) { return { user: userId, $or: [{ type: "ngo" }, { type: { $exists: false } }] }; }

export const createPickup = asyncHandler(async (req, res) => {
  const org = await Organization.findOne(ngoFilter(req.user._id));
  if (!org) return res.status(403).json({ message: "NGO profile required" });
  const request = await DonationRequest.findById(req.body.requestId).populate("donation");
  if (!request || String(request.ngo) !== String(org._id) || request.status !== "accepted") return res.status(400).json({ message: "Accepted request not found" });
  const scheduledAt = new Date(req.body.scheduledAt);
  if (!req.body.scheduledAt || Number.isNaN(scheduledAt.getTime())) return res.status(400).json({ message: "A valid scheduled pickup time is required" });
  const existing = await PickupTask.findOne({ request: request._id, status: { $ne: "cancelled" } });
  if (existing) return res.status(409).json({ message: "A pickup schedule already exists for this reservation" });
  const task = await PickupTask.create({ donation: request.donation._id, request: request._id, ngo: org._id, scheduledAt, pickupNote: String(req.body.pickupNote || "").trim() });
  await FoodDonation.updateOne({ _id: request.donation._id, status: "accepted" }, { $set: { scheduledPickupAt: scheduledAt } });
  await notify(request.donation.donor, "Pickup scheduled", `${org.name} scheduled pickup for "${request.donation.title}" on ${scheduledAt.toLocaleString()}.`, "pickup", task._id);
  res.status(201).json({ task });
});

export const listPickups = asyncHandler(async (req, res) => {
  let filter = {};
  if (req.user.role === "ngo") {
    const org = await Organization.findOne(ngoFilter(req.user._id));
    if (!org) return res.json({ tasks: [] });
    filter.ngo = org._id;
  } else if (req.user.role === "donor") {
    const donations = await FoodDonation.find({ donor: req.user._id }).select("_id");
    filter.donation = { $in: donations.map(d => d._id) };
  } else {
    return res.status(403).json({ message: "Not allowed" });
  }
  const tasks = await PickupTask.find(filter).populate("donation").populate("ngo", "name phone").sort({ scheduledAt: 1 });
  res.json({ tasks });
});

export const updatePickupStatus = asyncHandler(async (req, res) => {
  const task = await PickupTask.findById(req.params.id).populate("donation");
  if (!task) return res.status(404).json({ message: "Pickup task not found" });
  const org = await Organization.findOne(ngoFilter(req.user._id));
  if (!org || String(task.ngo) !== String(org._id)) return res.status(403).json({ message: "Only the owning NGO can update this pickup" });
  const next = req.body.status;
  const transitions = { scheduled: ["collected", "cancelled"] };
  if (!transitions[task.status]?.includes(next)) return res.status(400).json({ message: "Invalid status transition" });
  task.status = next;
  if (next === "collected") {
    task.collectedAt = new Date();
    await FoodDonation.updateOne({ _id: task.donation._id, status: { $in: ["accepted"] } }, { $set: { status: "picked_up", collectedAt: task.collectedAt } });
    await notify(task.donation.donor, "Donation collected", `Your donation "${task.donation.title}" was collected by ${org.name}.`, "pickup", task._id);
  }
  if (next === "cancelled") {
    await FoodDonation.updateOne({ _id: task.donation._id, status: "accepted" }, { $set: { scheduledPickupAt: null } });
  }
  if (req.body.pickupNote !== undefined) task.pickupNote = String(req.body.pickupNote).trim();
  await task.save();
  res.json({ task });
});
