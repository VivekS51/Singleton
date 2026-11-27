import { z } from "zod";
import { CHART_RANGES } from "@/lib/constants";

export const symbolSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z0-9.-]{1,12}$/, "Invalid ticker symbol");

export const searchQuerySchema = z
  .string()
  .trim()
  .min(1, "Enter at least 1 character")
  .max(40, "Search query too long");

export const chartRangeSchema = z.enum(CHART_RANGES);
