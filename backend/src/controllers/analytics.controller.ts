import type { Request, Response } from "express";
import { getAnalytics, type AnalyticsRange } from "../services/analytics.service";

export async function analyticsView(request: Request, response: Response) {
  const { range } = (request.validatedQuery ?? request.query) as { range: AnalyticsRange };
  // The admin dashboard consumes this object directly (not wrapped in { data }).
  response.json(await getAnalytics(range));
}
