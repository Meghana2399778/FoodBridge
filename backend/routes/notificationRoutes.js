import { Router } from "express";
import { protect } from "../middleware/authMiddleware.js";
import { listNotifications, markRead } from "../controllers/notificationController.js";
const router = Router();
router.use(protect);
router.get("/", listNotifications);
router.patch("/:id/read", markRead);
export default router;
