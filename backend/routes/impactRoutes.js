import { Router } from "express";
import { protect } from "../middleware/authMiddleware.js";
import { getImpact } from "../controllers/impactController.js";
const router = Router();
router.get("/dashboard", protect, getImpact);
export default router;
