import { Router } from "express";
import { authenticateAdmin } from "../middlewares/authenticate-admin";
import { validate } from "../middlewares/validate";
import { asyncHandler } from "../utils/async-handler";
import { logoBody, themeBody } from "../validators/settings";
import { logoDelete, logoUpdate, settingsView, themeUpdate } from "../controllers/settings.controller";

const router = Router();

router.get("/", asyncHandler(settingsView));
router.put("/theme", authenticateAdmin, validate("body", themeBody), asyncHandler(themeUpdate));
router.put("/logo", authenticateAdmin, validate("body", logoBody), asyncHandler(logoUpdate));
router.delete("/logo", authenticateAdmin, asyncHandler(logoDelete));

export default router;
