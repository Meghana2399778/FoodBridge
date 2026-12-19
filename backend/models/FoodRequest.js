import mongoose from "mongoose";

const foodRequestSchema = new mongoose.Schema({
  requester: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  organization: { type: mongoose.Schema.Types.ObjectId, ref: "Organization", required: true },
  organizationName: { type: String, required: true, trim: true },
  organizationAddress: { type: String, required: true, trim: true },
  requiredFoodQuantity: { type: String, required: true, trim: true },
  status: { type: String, enum: ["pending", "cancelled"], default: "pending" }
}, { timestamps: true });

export default mongoose.model("FoodRequest", foodRequestSchema);
