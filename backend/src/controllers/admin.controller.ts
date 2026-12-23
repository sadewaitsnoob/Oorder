import type { Request, Response } from "express";
import path from "node:path";
import { env } from "../config/env";
import { listMenu } from "../services/menu.service";
import { changeOrderStatus } from "../services/order.service";
import { listPayments, rejectPayment, verifyPayment } from "../services/payment.service";
import { createMenu, createTable, dashboardStats, deleteMenu, deleteTable, getOrderDetail, listOrders, listTables, paymentProofPath, updateMenu, updateTable } from "../services/admin.service";
import { sendData } from "../utils/response";

export async function dashboard(_request: Request, response: Response) {
  sendData(response, await dashboardStats());
}
export async function ordersList(request: Request, response: Response) {
  const page = Math.max(1, Number(request.query.page ?? 1));
  const limit = Math.min(100, Math.max(1, Number(request.query.limit ?? 20)));
  sendData(response, await listOrders(page, limit));
}
export async function orderDetail(request: Request, response: Response) {
  sendData(response, await getOrderDetail(Number(request.params.id)));
}
export async function orderStatus(request: Request, response: Response) {
  await changeOrderStatus(Number(request.params.id), request.body.status, request.admin!.user.id, request.body.note);
  sendData(response, { updated: true });
}
export async function menuAdminList(request: Request, response: Response) {
  const page = Math.max(1, Number(request.query.page ?? 1));
  const limit = Math.min(100, Math.max(1, Number(request.query.limit ?? 50)));
  sendData(response, await listMenu({ page, limit }, false));
}
export async function menuCreate(request: Request, response: Response) {
  sendData(response, await createMenu(request.body), 201);
}
export async function menuUpdate(request: Request, response: Response) {
  await updateMenu(Number(request.params.id), request.body);
  sendData(response, { updated: true });
}
export async function menuDelete(request: Request, response: Response) {
  await deleteMenu(Number(request.params.id));
  response.status(204).end();
}
export async function paymentsList(_request: Request, response: Response) {
  sendData(response, await listPayments());
}
export async function paymentProofFile(request: Request, response: Response) {
  const filename = await paymentProofPath(Number(request.params.id));
  if (path.basename(filename) !== filename) throw new Error("Stored payment proof path is invalid");
  response.download(path.resolve(env.UPLOAD_DIR, filename));
}
export async function paymentVerify(request: Request, response: Response) {
  await verifyPayment(Number(request.params.id), request.admin!.user.id);
  sendData(response, { verified: true });
}
export async function paymentReject(request: Request, response: Response) {
  await rejectPayment(Number(request.params.id), request.body.reason, request.admin!.user.id);
  sendData(response, { rejected: true });
}
export async function tablesList(_request: Request, response: Response) {
  sendData(response, await listTables());
}
export async function tableCreate(request: Request, response: Response) {
  sendData(response, await createTable(request.body), 201);
}
export async function tableUpdate(request: Request, response: Response) {
  sendData(response, { updated: true, ...(await updateTable(Number(request.params.id), request.body)) });
}
export async function tableDelete(request: Request, response: Response) {
  await deleteTable(Number(request.params.id));
  response.status(204).end();
}
