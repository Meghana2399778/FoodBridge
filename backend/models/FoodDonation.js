import mongoose from "mongoose";

const distributionSchema = new mongoose.Schema({
  organisation: { type: mongoose.Schema.Types.ObjectId, ref: "Organization", required: true },
  quantity: { type: Number, required: true, min: 0.1 },
  unit: { type: String, default: "servings" },
  distributedAt: { type: Date, default: Date.now },
  notes: { type: String, default: "" },
  receivedConfirmedAt: { type: Date, default: null }
}, { _id: true });

const foodDonationSchema = new mongoose.Schema({
  donor: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  donationType: { type: String, enum: ["immediate", "planned_event"], default: "immediate", index: true },
  title: { type: String, required: true, trim: true, maxlength: 120 },
  description: { type: String, default: "" },
  category: { type: String, enum: ["cooked", "packaged", "produce", "bakery", "dairy", "other"], required: true },
  quantity: { type: Number, required: true, min: 0.1 },
  unit: { type: String, default: "kg" },
  servings: { type: Number, default: 0, min: 0 },
  preparedAt: { type: Date },
  safeUntil: { type: Date, required: true, index: true },
  availableFrom: { type: Date, default: Date.now },
  pickupWindowStart: { type: Date },
  pickupWindowEnd: { type: Date },
  eventName: { type: String, default: "", trim: true },
  eventDate: { type: Date },
  allergens: [{ type: String }],
  storageInstructions: { type: String, default: "" },
  foodSafety: {
    packagingIntact: { type: Boolean, default: true },
    contaminationFree: { type: Boolean, default: true },
    temperatureSafe: { type: Boolean, default: true },
    notes: { type: String, default: "" }
  },
  imageUrl: { type: String, default: "" },
  address: { type: String, required: true },
  location: {
    type: { type: String, enum: ["Point"], default: "Point" },
    coordinates: { type: [Number], required: true }
  },
  status: {
    type: String,
    enum: ["announced", "available", "accepted", "picked_up", "partially_distributed", "distributed", "expired", "cancelled", "rejected"],
    default: "available",
    index: true
  },
  reservedBy: { type: mongoose.Schema.Types.ObjectId, ref: "Organization", default: null },
  acceptedAt: { type: Date, default: null },
  scheduledPickupAt: { type: Date, default: null },
  collectedAt: { type: Date, default: null },
  actualDeliveredAt: { type: Date, default: null },
  rejectionReason: { type: String, default: "" },
  distributions: [distributionSchema]
}, { timestamps: true });
foodDonationSchema.index({ location: "2dsphere" });
foodDonationSchema.index({ status: 1, safeUntil: 1 });
foodDonationSchema.index({ donationType: 1, availableFrom: 1 });
export default mongoose.model("FoodDonation", foodDonationSchema);
