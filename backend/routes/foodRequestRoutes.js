import { Router } from "express";
import { protect, authorize } from "../middleware/authMiddleware.js";
import { createFoodRequest, listMyFoodRequests, cancelFoodRequest } from "../controllers/foodRequestController.js";

const router = Router();
router.use(protect, authorize("organisation"));
router.post("/", createFoodRequest);
router.get("/mine", listMyFoodRequests);
router.patch("/:id/cancel", cancelFoodRequest);

export default router;
