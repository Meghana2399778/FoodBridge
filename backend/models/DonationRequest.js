import mongoose from "mongoose";

const donationRequestSchema = new mongoose.Schema({
  donation: { type: mongoose.Schema.Types.ObjectId, ref: "FoodDonation", required: true },
  ngo: { type: mongoose.Schema.Types.ObjectId, ref: "Organization", required: true },
  message: { type: String, default: "" },
  status: { type: String, enum: ["pending", "accepted", "rejected", "cancelled", "completed"], default: "pending" }
}, { timestamps: true });
donationRequestSchema.index({ donation: 1, ngo: 1 }, { unique: true });
export default mongoose.model("DonationRequest", donationRequestSchema);
