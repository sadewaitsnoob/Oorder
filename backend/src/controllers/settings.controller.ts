import type { Request, Response } from "express";
import { getSettings, removeLogo, updateLogo, updateTheme } from "../services/settings.service";
import { sendData } from "../utils/response";

export async function settingsView(_request: Request, response: Response) {
  // The frontend brand loader reads { theme, logo } directly.
  response.json(await getSettings());
}

export async function themeUpdate(request: Request, response: Response) {
  sendData(response, await updateTheme(request.body.theme));
}

export async function logoUpdate(request: Request, response: Response) {
  sendData(response, await updateLogo(request.body.logo));
}

export async function logoDelete(_request: Request, response: Response) {
  sendData(response, await removeLogo());
}
