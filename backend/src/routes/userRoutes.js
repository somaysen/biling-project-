import { Router } from "express";
import { getMe, getUsers } from "../controllers/userController.js";
import { authorize, protect } from "../middleware/authMiddleware.js";

const router = Router();

router.get("/me", protect, getMe);
router.get("/", protect, authorize("Manager", "Super Manager", "Admin", "Super Admin"), getUsers);

export default router;
