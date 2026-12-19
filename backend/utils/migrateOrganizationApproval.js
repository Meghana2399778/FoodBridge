import Organization from "../models/Organization.js";
import User from "../models/User.js";

export async function migrateOrganizationApproval() {
  await Organization.collection.updateMany(
    { approvalStatus: { $exists: false } },
    { $set: { approvalStatus: "pending" } }
  );
  await Organization.collection.updateMany(
    { approvalStatus: "pending", verified: true },
    { $set: { approvalStatus: "approved", reviewedAt: new Date() } }
  );
  await Organization.collection.updateMany(
    { type: { $exists: false } },
    { $set: { type: "ngo" } }
  );

  // Legacy NGO users may have no Organization document at all. Create a pending
  // registration record for them without touching existing Organization docs.
  const ngoUsers = await User.find({ role: "ngo" }).select("_id name phone createdAt updatedAt").lean();
  for (const user of ngoUsers) {
    const exists = await Organization.exists({ user: user._id });
    if (exists) continue;
    await Organization.updateOne(
      { user: user._id },
      { $setOnInsert: {
        type: "ngo",
        name: user.name,
        registrationNumber: "",
        description: "",
        address: "Address pending",
        location: { type: "Point", coordinates: [0, 0] },
        verified: false,
        approvalStatus: "pending",
        rejectionReason: "",
        reviewedAt: null
      } },
      { upsert: true, setDefaultsOnInsert: true }
    );
  }
}
