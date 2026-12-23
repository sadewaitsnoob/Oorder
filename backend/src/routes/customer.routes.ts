import { Router } from "express";
import rateLimit from "express-rate-limit";
import multer from "multer";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { mkdirSync } from "node:fs";
import { readFile, unlink } from "node:fs/promises";
import { env } from "../config/env";
import { badRequest } from "../utils/errors";
import { asyncHandler } from "../utils/async-handler";
import { requireGuest } from "../middlewares/require-guest";
import { validate } from "../middlewares/validate";
import { idParam } from "../validators/common";
import { addCartItemBody, checkoutBody, guestSessionBody, menuQuery, updateCartItemBody } from "../validators/customer";
import { menuDetail, menuList, guestSession, cartView, cartAdd, cartUpdate, cartDelete, orderCheckout, orderTracking, paymentProof } from "../controllers/customer.controller";

const router = Router();
const sensitiveLimit = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: true, legacyHeaders: false });
const uploadDir = path.resolve(env.UPLOAD_DIR);
mkdirSync(uploadDir, { recursive: true });
const allowed = new Map([
  [".jpg", ["image/jpeg", "ffd8ff"]],
  [".jpeg", ["image/jpeg", "ffd8ff"]],
  [".png", ["image/png", "89504e47"]],
  [".pdf", ["application/pdf", "25504446"]]
]);
const upload = multer({
  storage: multer.diskStorage({
    destination: (_request, _file, callback) => callback(null, uploadDir),
    filename: (_request, file, callback) => callback(null, `${Date.now()}-${randomUUID()}${path.extname(file.originalname).toLowerCase()}`)
  }),
  limits: { fileSize: env.MAX_UPLOAD_BYTES, files: 1 },
  fileFilter: (_request, file, callback) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const rule = allowed.get(ext);
    if (!rule || file.mimetype !== rule[0]) {
      callback(badRequest("Unsupported payment proof file type"));
      return;
    }
    callback(null, true);
  }
});
const validateProofSignature: import("express").RequestHandler = async (request, _response, next) => {
  if (!request.file) {
    next();
    return;
  }
  try {
    const extension = path.extname(request.file.originalname).toLowerCase();
    const rule = allowed.get(extension);
    const content = await readFile(request.file.path);
    if (!rule || !content.subarray(0, rule[1].length / 2).toString("hex").startsWith(rule[1])) {
      await unlink(request.file.path);
      next(badRequest("Payment proof content does not match its file type"));
      return;
    }
    next();
  } catch (error) {
    next(error);
  }
};

router.get("/menu", validate("query", menuQuery), asyncHandler(menuList));
router.get("/menu/:id", validate("params", idParam), asyncHandler(menuDetail));
router.post("/guest/session", sensitiveLimit, validate("body", guestSessionBody), asyncHandler(guestSession));
router.get("/cart", requireGuest, asyncHandler(cartView));
router.post("/cart/items", requireGuest, validate("body", addCartItemBody), asyncHandler(cartAdd));
router.patch("/cart/items/:id", requireGuest, validate("params", idParam), validate("body", updateCartItemBody), asyncHandler(cartUpdate));
router.delete("/cart/items/:id", requireGuest, validate("params", idParam), asyncHandler(cartDelete));
router.post("/checkout", requireGuest, sensitiveLimit, validate("body", checkoutBody), asyncHandler(orderCheckout));
router.get("/orders/:trackingToken", asyncHandler(orderTracking));
router.post("/payments/proof", sensitiveLimit, upload.single("proof"), validateProofSignature, asyncHandler(paymentProof));

export default router;
