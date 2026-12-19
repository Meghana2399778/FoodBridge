import Organization from "../models/Organization.js";
import FoodDonation from "../models/FoodDonation.js";
import DonationRequest from "../models/DonationRequest.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { notify } from "../services/notificationService.js";

export const listRecipients = asyncHandler(async (_req, res) => {
  const organizations = await Organization.find({ type: "organisation" }).populate("user", "name email phone").sort({ name: 1 });
  res.json({ organizations });
});

export const myDistributions = asyncHandler(async (req, res) => {
  const org = await Organization.findOne({ user: req.user._id, type: "organisation" });
  if (!org) return res.json({ distributions: [] });
  const donations = await FoodDonation.find({ "distributions.organisation": org._id })
    .populate("reservedBy", "name phone")
    .populate("donor", "name")
    .sort({ updatedAt: -1 });
  const distributions = [];
  for (const donation of donations) {
    for (const dist of donation.distributions) {
      if (String(dist.organisation) === String(org._id)) {
        distributions.push({
          donationId: donation._id,
          distributionId: dist._id,
          title: donation.title,
          category: donation.category,
          quantity: dist.quantity,
          unit: dist.unit,
          notes: dist.notes,
          distributedAt: dist.distributedAt,
          receivedConfirmedAt: dist.receivedConfirmedAt,
          donationStatus: donation.status,
          ngo: donation.reservedBy,
          donorName: donation.donor?.name,
          address: donation.address
        });
      }
    }
  }
  res.json({ distributions, organization: org });
});

export const confirmReceipt = asyncHandler(async (req, res) => {
  const org = await Organization.findOne({ user: req.user._id, type: "organisation" });
  if (!org) return res.status(403).json({ message: "Organisation profile required" });
  const donation = await FoodDonation.findById(req.params.donationId).populate("reservedBy", "name user");
  if (!donation) return res.status(404).json({ message: "Donation not found" });
  const dist = (donation.distributions || []).id(req.params.distributionId);
  if (!dist || String(dist.organisation) !== String(org._id)) return res.status(404).json({ message: "Distribution not found" });
  if (dist.receivedConfirmedAt) return res.status(400).json({ message: "Receipt already confirmed" });
  dist.receivedConfirmedAt = new Date();
  const allConfirmed = donation.distributions.every(d => d.receivedConfirmedAt);
  await donation.save();
  await notify(donation.reservedBy?.user, "Distribution receipt confirmed", `${org.name} confirmed receipt for "${donation.title}".`, "distribution", donation._id);
  if (allConfirmed) {
    await DonationRequest.updateMany({ donation: donation._id, status: "accepted" }, { $set: { status: "completed" } });
    if (donation.status === "distributed") {
      donation.actualDeliveredAt = donation.actualDeliveredAt || new Date();
      await donation.save();
    }
  }
  res.json({ donation, distribution: dist });
});
