import mongoose from "mongoose";

const organizationSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true },
  type: { type: String, enum: ["ngo", "organisation"], required: true, index: true },
  name: { type: String, required: true, trim: true },
  registrationNumber: { type: String, default: "" },
  description: { type: String, default: "" },
  address: { type: String, required: true },
  foodNeeds: { type: String, default: "" },
  capacity: { type: String, default: "" },
  location: {
    type: { type: String, enum: ["Point"], default: "Point" },
    coordinates: { type: [Number], required: true }
  },
  verified: { type: Boolean, default: false },
  approvalStatus: {
    type: String,
    enum: ["pending", "approved", "rejected"],
    default: "pending",
    index: true
  },
  rejectionReason: { type: String, default: "" },
  reviewedAt: { type: Date, default: null }
}, { timestamps: true });
organizationSchema.index({ location: "2dsphere" });
export default mongoose.model("Organization", organizationSchema);
