import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import cookieParser from "cookie-parser";
import morgan from "morgan";
import rateLimit from "express-rate-limit";
import connectDB from "./config/db.js";
import { errorHandler, notFound } from "./middleware/errorMiddleware.js";
import authRoutes from "./routes/authRoutes.js";
import donationRoutes from "./routes/donationRoutes.js";
import requestRoutes from "./routes/requestRoutes.js";
import pickupRoutes from "./routes/pickupRoutes.js";
import organizationRoutes from "./routes/organizationRoutes.js";
import notificationRoutes from "./routes/notificationRoutes.js";
import impactRoutes from "./routes/impactRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import distributionRoutes from "./routes/organisationDistributionRoutes.js";
import foodRequestRoutes from "./routes/foodRequestRoutes.js";
import { runExpiryJob } from "./jobs/expireDonations.js";
import { migrateOrganizationApproval } from "./utils/migrateOrganizationApproval.js";

dotenv.config();
const app = express();

app.use(cors({
  origin: process.env.CLIENT_URL || "http://localhost:5173",
  credentials: true
}));
app.use(express.json({ limit: "2mb" }));
app.use(cookieParser());
app.use(morgan("dev"));
app.use("/api", rateLimit({ windowMs: 15 * 60 * 1000, limit: 300 }));

app.get("/api/health", (_req, res) => res.json({ status: "ok", service: "FoodBridge API" }));
app.use("/api/auth", authRoutes);
app.use("/api/donations", donationRoutes);
app.use("/api/requests", requestRoutes);
app.use("/api/pickups", pickupRoutes);
app.use("/api/organizations", organizationRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/impact", impactRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/distributions", distributionRoutes);
app.use("/api/food-requests", foodRequestRoutes);

app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
connectDB().then(async () => {
  try { await migrateOrganizationApproval(); } catch (e) { console.error("Organization approval migration failed:", e.message); }
  async function tickExpiry() {
    try {
      const r = await runExpiryJob();
      if (r.expiredCount || r.notificationsCreated) console.log(`Expiry job: expired=${r.expiredCount}, notifications=${r.notificationsCreated}`);
    } catch (e) { console.error("Expiry job failed:", e.message); }
  }
  await tickExpiry(); // run once on startup
  setInterval(tickExpiry, 60 * 1000); // check every minute for timely 6h/24h alerts
  app.listen(PORT, () => console.log(`FoodBridge API running on port ${PORT}`));
}).catch(err => {
  console.error("Database connection failed:", err.message);
  process.exit(1);
});
