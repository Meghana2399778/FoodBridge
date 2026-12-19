import { Router } from "express";
import { protect, authorize } from "../middleware/authMiddleware.js";
import { createOrUpdateOrganization, getMyOrganization } from "../controllers/organizationController.js";
const router = Router();
router.use(protect, authorize("ngo", "organisation"));
router.get("/me", getMyOrganization);
router.put("/me", createOrUpdateOrganization);

export default router;