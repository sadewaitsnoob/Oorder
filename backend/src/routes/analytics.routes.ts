import { Router } from "express";
import { authenticateAdmin } from "../middlewares/authenticate-admin";
import { validate } from "../middlewares/validate";
import { asyncHandler } from "../utils/async-handler";
import { analyticsQuery } from "../validators/analytics";
import { analyticsView } from "../controllers/analytics.controller";

const router = Router();

router.use(authenticateAdmin);
router.get("/", validate("query", analyticsQuery), asyncHandler(analyticsView));

export default router;
