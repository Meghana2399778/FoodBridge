import FoodDonation from "../models/FoodDonation.js";
import DonationRequest from "../models/DonationRequest.js";
import PickupTask from "../models/PickupTask.js";
import Organization from "../models/Organization.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { notify } from "../services/notificationService.js";
import { EXPIRY_WARNING_HOURS, EXPIRY_URGENT_HOURS } from "../services/expiryService.js";

function parseCoords(coordinates) {
  if (!Array.isArray(coordinates) || coordinates.length !== 2) return null;
  const lng = Number(coordinates[0]); const lat = Number(coordinates[1]);
  if (!Number.isFinite(lng) || !Number.isFinite(lat) || lng < -180 || lng > 180 || lat < -90 || lat > 90) return null;
  return [lng, lat];
}
function parseDate(value, field) {
  if (!value) return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) throw Object.assign(new Error(`${field} must be a valid date`), { statusCode: 400 });
  return d;
}
function computeStatus(body, safeUntil) {
  const type = body.donationType === "planned_event" ? "planned_event" : "immediate";
  const availableFrom = parseDate(body.availableFrom, "Available from") || new Date();
  if (type === "planned_event" && availableFrom > new Date()) return "announced";
  if (safeUntil <= new Date()) return "expired";
  return "available";
}
function validateSafety(body) {
  const fs = body.foodSafety || {};
  const packagingIntact = fs.packagingIntact !== false;
  const contaminationFree = fs.contaminationFree !== false;
  const temperatureSafe = fs.temperatureSafe !== false;
  if (!packagingIntact || !contaminationFree || !temperatureSafe) {
    const reason = !contaminationFree ? "Potential contamination reported" : !temperatureSafe ? "Temperature/storage safety concern reported" : "Packaging integrity concern reported";
    return { ok: false, reason };
  }
  return { ok: true, reason: "" };
}

export const createDonation = asyncHandler(async (req, res) => {
  const { title, category, quantity, safeUntil, address, coordinates } = req.body;
  const coords = parseCoords(coordinates);
  if (!title || !category || quantity === undefined || !safeUntil || !address || !coords) {
    return res.status(400).json({ message: "Title, category, quantity, safeUntil, address and valid [longitude, latitude] coordinates are required" });
  }
  const qty = Number(quantity);
  if (!Number.isFinite(qty) || qty <= 0) return res.status(400).json({ message: "Quantity must be greater than 0" });
  const safeUntilDate = parseDate(safeUntil, "Safe-use deadline");
  if (safeUntilDate <= new Date()) return res.status(400).json({ message: "Safe-use deadline must be a future date" });
  const preparedAt = parseDate(req.body.preparedAt, "Prepared at");
  const availableFrom = parseDate(req.body.availableFrom, "Available from") || new Date();
  const pickupWindowStart = parseDate(req.body.pickupWindowStart, "Pickup window start");
  const pickupWindowEnd = parseDate(req.body.pickupWindowEnd, "Pickup window end");
  if (pickupWindowStart && pickupWindowEnd && pickupWindowEnd < pickupWindowStart) return res.status(400).json({ message: "Pickup window end must be after start" });
  const safety = validateSafety(req.body);
  const status = safety.ok ? computeStatus(req.body, safeUntilDate) : "rejected";
  const donation = await FoodDonation.create({
    donor: req.user._id,
    donationType: req.body.donationType === "planned_event" ? "planned_event" : "immediate",
    title: String(title).trim(), description: String(req.body.description || "").trim(), category,
    quantity: qty, unit: req.body.unit || "kg", servings: Math.max(0, Number(req.body.servings || 0)),
    preparedAt, safeUntil: safeUntilDate, availableFrom, pickupWindowStart, pickupWindowEnd,
    eventName: String(req.body.eventName || "").trim(), eventDate: parseDate(req.body.eventDate, "Event date"),
    allergens: Array.isArray(req.body.allergens) ? req.body.allergens : String(req.body.allergens || "").split(",").map(x => x.trim()).filter(Boolean),
    storageInstructions: String(req.body.storageInstructions || "").trim(),
    foodSafety: { packagingIntact: req.body.foodSafety?.packagingIntact !== false, contaminationFree: req.body.foodSafety?.contaminationFree !== false, temperatureSafe: req.body.foodSafety?.temperatureSafe !== false, notes: String(req.body.foodSafety?.notes || "").trim() },
    imageUrl: String(req.body.imageUrl || "").trim(), address: String(address).trim(),
    location: { type: "Point", coordinates: coords }, status, rejectionReason: safety.ok ? "" : safety.reason
  });
  res.status(201).json({ donation, message: safety.ok ? undefined : `Donation was recorded as rejected: ${safety.reason}` });
});

export const listDonations = asyncHandler(async (req, res) => {
  const { status, category, search, nearLng, nearLat, maxDistance = 20000, minQuantity, maxQuantity, expiryBefore, donationType } = req.query;
  const filter = {};
  const now = new Date();
  if (status) {
    const allowed = ["announced","available","accepted","picked_up","partially_distributed","distributed","expired","cancelled","rejected"];
    if (status !== "all") { if (!allowed.includes(status)) return res.status(400).json({ message: "Invalid status filter" }); filter.status = status; }
  } else {
    filter.status = { $in: ["available", "announced"] }; filter.safeUntil = { $gt: now };
  }
  if (category) filter.category = category;
  if (donationType) filter.donationType = donationType;
  if (search) filter.title = { $regex: String(search), $options: "i" };
  if (minQuantity !== undefined || maxQuantity !== undefined) {
    filter.quantity = {};
    if (minQuantity !== undefined && minQuantity !== "") filter.quantity.$gte = Number(minQuantity);
    if (maxQuantity !== undefined && maxQuantity !== "") filter.quantity.$lte = Number(maxQuantity);
    if (Object.keys(filter.quantity).length === 0) delete filter.quantity;
  }
  if (expiryBefore) { const d = parseDate(expiryBefore, "expiryBefore"); filter.safeUntil = { ...(filter.safeUntil || {}), $lte: d }; }
  if (nearLng !== undefined && nearLat !== undefined && nearLng !== "" && nearLat !== "") {
    filter.location = { $near: { $geometry: { type: "Point", coordinates: [Number(nearLng), Number(nearLat)] }, $maxDistance: Math.min(Number(maxDistance) || 20000, 100000) } };
  }
  await FoodDonation.updateMany({ status: "announced", availableFrom: { $lte: now }, safeUntil: { $gt: now } }, { $set: { status: "available" } });
  const donations = await FoodDonation.find(filter).populate("donor", "name").populate("reservedBy", "name").sort({ safeUntil: 1, createdAt: -1 }).limit(150);
  res.json({ donations });
});

export const getDonation = asyncHandler(async (req, res) => {
  const donation = await FoodDonation.findById(req.params.id)
    .populate("donor", "name email phone").populate("reservedBy", "name address phone").populate("distributions.organisation", "name address type");
  if (!donation) return res.status(404).json({ message: "Donation not found" });
  res.json({ donation });
});

export const listExpiryAlerts = asyncHandler(async (req, res) => {
  const now = new Date();
  const warningEnd = new Date(now.getTime() + EXPIRY_WARNING_HOURS * 60 * 60 * 1000);
  const role = req.user.role;
  let filter = {};

  const notDelivered = { $in: ["available", "announced", "accepted", "picked_up", "partially_distributed", "expired"] };

  if (role === "donor") {
    // Donors see their own donations that are expiring soon or expired (not delivered)
    filter = { donor: req.user._id, status: notDelivered, safeUntil: { $lte: warningEnd } };
  } else if (role === "ngo") {
    // NGOs see available opportunities nearing expiry + donations reserved by them nearing expiry
    const org = await Organization.findOne({ user: req.user._id, $or: [{ type: "ngo" }, { type: { $exists: false } }] });
    const or = [{ status: { $in: ["available", "announced"] } }];
    if (org) or.push({ reservedBy: org._id, status: { $in: ["accepted", "picked_up", "partially_distributed", "expired"] } });
    filter = { $and: [{ safeUntil: { $lte: warningEnd } }, { $or: or }] };
  } else {
    filter = { status: notDelivered, safeUntil: { $lte: warningEnd } };
  }

  const donations = await FoodDonation.find(filter)
    .populate("donor", "name email phone")
    .populate("reservedBy", "name")
    .sort({ safeUntil: 1 })
    .limit(100);

  const items = donations.map(d => {
    const msLeft = new Date(d.safeUntil).getTime() - now.getTime();
    const expired = msLeft <= 0 || d.status === "expired";
    const hours = msLeft / (1000 * 60 * 60);
    const level = expired ? "expired" : (hours <= EXPIRY_URGENT_HOURS ? "urgent" : "warning");
    return {
      _id: d._id,
      title: d.title,
      quantity: d.quantity,
      unit: d.unit,
      status: d.status,
      safeUntil: d.safeUntil,
      address: d.address,
      donorName: d.donor?.name || "Donor",
      donorPhone: d.donor?.phone || "",
      reservedByName: d.reservedBy?.name || "",
      minutesLeft: Math.max(0, Math.round(msLeft / 60000)),
      level
    };
  });

  res.json({ alerts: items, config: { warningHours: EXPIRY_WARNING_HOURS, urgentHours: EXPIRY_URGENT_HOURS } });
});

export const updateDonation = asyncHandler(async (req, res) => {
  const donation = await FoodDonation.findById(req.params.id);
  if (!donation) return res.status(404).json({ message: "Donation not found" });
  if (String(donation.donor) !== String(req.user._id)) return res.status(403).json({ message: "Only the donor can edit this donation" });
  if (!["available", "announced", "rejected"].includes(donation.status)) return res.status(403).json({ message: "Only unclaimed donations can be edited" });
  const allowed = ["title", "description", "category", "quantity", "unit", "servings", "preparedAt", "safeUntil", "availableFrom", "pickupWindowStart", "pickupWindowEnd", "eventName", "eventDate", "storageInstructions", "imageUrl", "address", "donationType"];
  allowed.forEach(key => { if (req.body[key] !== undefined) donation[key] = req.body[key]; });
  if (req.body.quantity !== undefined) { const qty = Number(req.body.quantity); if (!Number.isFinite(qty) || qty <= 0) return res.status(400).json({ message: "Quantity must be greater than 0" }); donation.quantity = qty; }
  if (req.body.servings !== undefined) donation.servings = Math.max(0, Number(req.body.servings || 0));
  if (req.body.safeUntil !== undefined) { const d = parseDate(req.body.safeUntil, "Safe-use deadline"); if (d <= new Date()) return res.status(400).json({ message: "Safe-use deadline must be a future date" }); donation.safeUntil = d; }
  ["preparedAt","availableFrom","pickupWindowStart","pickupWindowEnd","eventDate"].forEach(f => { if (req.body[f] !== undefined) donation[f] = parseDate(req.body[f], f); });
  if (donation.pickupWindowStart && donation.pickupWindowEnd && donation.pickupWindowEnd < donation.pickupWindowStart) return res.status(400).json({ message: "Pickup window end must be after start" });
  if (req.body.allergens !== undefined) donation.allergens = Array.isArray(req.body.allergens) ? req.body.allergens : String(req.body.allergens || "").split(",").map(x => x.trim()).filter(Boolean);
  if (req.body.foodSafety) donation.foodSafety = { packagingIntact: req.body.foodSafety.packagingIntact !== false, contaminationFree: req.body.foodSafety.contaminationFree !== false, temperatureSafe: req.body.foodSafety.temperatureSafe !== false, notes: String(req.body.foodSafety.notes ?? donation.foodSafety?.notes ?? "").trim() };
  if (req.body.coordinates) { const coords = parseCoords(req.body.coordinates); if (!coords) return res.status(400).json({ message: "Coordinates must be valid decimal degrees: [longitude, latitude]" }); donation.location.coordinates = coords; }
  const safety = validateSafety({ foodSafety: donation.foodSafety });
  if (!safety.ok) { donation.status = "rejected"; donation.rejectionReason = safety.reason; } else { donation.rejectionReason = ""; donation.status = computeStatus(donation, donation.safeUntil); }
  await donation.save();
  res.json({ donation });
});

export const cancelDonation = asyncHandler(async (req, res) => {
  const donation = await FoodDonation.findById(req.params.id);
  if (!donation) return res.status(404).json({ message: "Donation not found" });
  if (String(donation.donor) !== String(req.user._id)) return res.status(403).json({ message: "Only the donor can cancel this donation" });
  if (!["available", "announced", "accepted"].includes(donation.status)) return res.status(403).json({ message: "This donation can no longer be cancelled" });
  if (donation.status === "accepted") {
    const collected = await PickupTask.findOne({ donation: donation._id, status: "collected" });
    if (collected) return res.status(409).json({ message: "Cannot cancel a donation after collection" });
    const request = await DonationRequest.findOne({ donation: donation._id, status: "accepted" });
    await PickupTask.updateMany({ donation: donation._id, status: "scheduled" }, { $set: { status: "cancelled" } });
    if (request) { request.status = "cancelled"; await request.save(); const org = await Organization.findById(request.ngo); await notify(org?.user, "Donation cancelled by donor", `"${donation.title}" was cancelled by the donor.`, "reservation", donation._id); }
  }
  donation.status = "cancelled"; donation.reservedBy = null; await donation.save();
  res.json({ donation });
});

export const myDonations = asyncHandler(async (req, res) => {
  const donations = await FoodDonation.find({ donor: req.user._id }).populate("reservedBy", "name").sort({ createdAt: -1 });
  res.json({ donations });
});
