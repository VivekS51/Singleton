import { z } from "zod";
import { RISK_TOLERANCES } from "@/lib/constants";

export const signInSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

export const signUpSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(80, "Name is too long"),
  email: z.string().trim().email("Enter a valid email address"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128, "Password is too long"),
  country: z.string().trim().min(2, "Country is required").max(80),
  investmentGoals: z
    .string()
    .trim()
    .min(2, "Investment goal is required")
    .max(120),
  riskTolerance: z.enum(RISK_TOLERANCES),
  preferredIndustry: z
    .string()
    .trim()
    .min(2, "Preferred industry is required")
    .max(80),
});

export type SignInInput = z.infer<typeof signInSchema>;
export type SignUpInput = z.infer<typeof signUpSchema>;
