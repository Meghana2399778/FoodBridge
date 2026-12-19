import mongoose from "mongoose";

const pickupTaskSchema = new mongoose.Schema({
  donation: { type: mongoose.Schema.Types.ObjectId, ref: "FoodDonation", required: true },
  request: { type: mongoose.Schema.Types.ObjectId, ref: "DonationRequest", required: true, unique: true },
  ngo: { type: mongoose.Schema.Types.ObjectId, ref: "Organization", required: true },
  scheduledAt: { type: Date, required: true },
  status: { type: String, enum: ["scheduled", "collected", "cancelled"], default: "scheduled" },
  pickupNote: { type: String, default: "" },
  collectedAt: { type: Date, default: null }
}, { timestamps: true });
export default mongoose.model("PickupTask", pickupTaskSchema);
