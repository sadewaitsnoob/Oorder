import type { Request, Response } from "express";
import { createGuestSession } from "../services/guest.service";
import { addItem, getCart, removeItem, updateItem } from "../services/cart.service";
import { checkout, getTrackedOrder } from "../services/order.service";
import { listMenu, getMenuItem, type MenuListOptions } from "../services/menu.service";
import { submitPaymentProof } from "../services/payment.service";
import { sendData } from "../utils/response";
import { badRequest } from "../utils/errors";
import { unlink } from "node:fs/promises";

export async function menuList(request: Request, response: Response) {
  sendData(response, await listMenu((request.validatedQuery ?? request.query) as MenuListOptions));
}
export async function menuDetail(request: Request, response: Response) {
  sendData(response, await getMenuItem(Number(request.params.id)));
}
export async function guestSession(request: Request, response: Response) {
  sendData(response, await createGuestSession(request.body.qrToken), 201);
}
export async function cartView(request: Request, response: Response) {
  sendData(response, await getCart(request.guest!.id));
}
export async function cartAdd(request: Request, response: Response) {
  sendData(response, await addItem(request.guest!.id, request.body.menuId, request.body.quantity), 201);
}
export async function cartUpdate(request: Request, response: Response) {
  await updateItem(request.guest!.id, Number(request.params.id), request.body.quantity);
  sendData(response, { updated: true });
}
export async function cartDelete(request: Request, response: Response) {
  await removeItem(request.guest!.id, Number(request.params.id));
  response.status(204).end();
}
export async function orderCheckout(request: Request, response: Response) {
  const result = await checkout(request.guest!.id, request.body);
  sendData(response, result, result.trackingToken ? 201 : 200);
}
export async function orderTracking(request: Request, response: Response) {
  sendData(response, await getTrackedOrder(String(request.params.trackingToken)));
}
export async function paymentProof(request: Request, response: Response) {
  if (!request.file) throw badRequest("Payment proof file is required");
  const trackingToken = String(request.body.trackingToken ?? "");
  if (trackingToken.length < 32) {
    await unlink(request.file.path);
    throw badRequest("Valid trackingToken is required");
  }
  try {
    await submitPaymentProof(trackingToken, request.file.filename);
  } catch (error) {
    await unlink(request.file.path);
    throw error;
  }
  sendData(response, { submitted: true }, 201);
}
