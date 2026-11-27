"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { authClient } from "@/lib/auth/auth-client";
import {
  INVESTMENT_GOALS,
  PREFERRED_INDUSTRIES,
  RISK_TOLERANCES,
} from "@/lib/constants";
import { signUpSchema, type SignUpInput } from "@/lib/validators/auth";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";

export function SignUpForm() {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignUpInput>({
    resolver: zodResolver(signUpSchema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
      country: "United States",
      investmentGoals: INVESTMENT_GOALS[0],
      riskTolerance: "MODERATE",
      preferredIndustry: PREFERRED_INDUSTRIES[0],
    },
  });

  async function onSubmit(values: SignUpInput) {
    setServerError(null);
    const { error } = await authClient.signUp.email({
      name: values.name,
      email: values.email,
      password: values.password,
      country: values.country,
      investmentGoals: values.investmentGoals,
      riskTolerance: values.riskTolerance,
      preferredIndustry: values.preferredIndustry,
    });

    if (error) {
      setServerError(error.message || "Could not create account.");
      return;
    }

    router.push("/");
    router.refresh();
  }

  return (
    <Card className="border-border/80 bg-card/90">
      <CardHeader>
        <CardTitle className="text-xl">Create your Singleton account</CardTitle>
        <CardDescription>
          Personalize your AI market digests, watchlist, and price alerts.
        </CardDescription>
      </CardHeader>
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <CardContent className="space-y-3.5">
          {serverError && (
            <div
              role="alert"
              className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
            >
              {serverError}
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="name">Full name</Label>
            <Input
              id="name"
              placeholder="Alex Rivera"
              autoComplete="name"
              aria-invalid={Boolean(errors.name)}
              {...register("name")}
            />
            {errors.name && (
              <p className="text-xs text-destructive">{errors.name.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              placeholder="alex@example.com"
              autoComplete="email"
              aria-invalid={Boolean(errors.email)}
              {...register("email")}
            />
            {errors.email && (
              <p className="text-xs text-destructive">{errors.email.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              type="password"
              placeholder="Minimum 8 characters"
              autoComplete="new-password"
              aria-invalid={Boolean(errors.password)}
              {...register("password")}
            />
            {errors.password && (
              <p className="text-xs text-destructive">
                {errors.password.message}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="country">Country</Label>
              <Input
                id="country"
                placeholder="United States"
                aria-invalid={Boolean(errors.country)}
                {...register("country")}
              />
              {errors.country && (
                <p className="text-xs text-destructive">
                  {errors.country.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="riskTolerance">Risk tolerance</Label>
              <Select id="riskTolerance" {...register("riskTolerance")}>
                {RISK_TOLERANCES.map((risk) => (
                  <option key={risk} value={risk}>
                    {risk.charAt(0) + risk.slice(1).toLowerCase()}
                  </option>
                ))}
              </Select>
              {errors.riskTolerance && (
                <p className="text-xs text-destructive">
                  {errors.riskTolerance.message}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="investmentGoals">Investment goal</Label>
              <Select id="investmentGoals" {...register("investmentGoals")}>
                {INVESTMENT_GOALS.map((goal) => (
                  <option key={goal} value={goal}>
                    {goal}
                  </option>
                ))}
              </Select>
              {errors.investmentGoals && (
                <p className="text-xs text-destructive">
                  {errors.investmentGoals.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="preferredIndustry">Preferred industry</Label>
              <Select id="preferredIndustry" {...register("preferredIndustry")}>
                {PREFERRED_INDUSTRIES.map((industry) => (
                  <option key={industry} value={industry}>
                    {industry}
                  </option>
                ))}
              </Select>
              {errors.preferredIndustry && (
                <p className="text-xs text-destructive">
                  {errors.preferredIndustry.message}
                </p>
              )}
            </div>
          </div>
        </CardContent>

        <CardFooter className="flex flex-col gap-3">
          <Button type="submit" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Creating account...
              </>
            ) : (
              "Create account"
            )}
          </Button>
          <p className="text-center text-xs text-muted-foreground">
            Already have an account?{" "}
            <Link
              href="/sign-in"
              className="font-medium text-primary hover:underline"
            >
              Sign in
            </Link>
          </p>
        </CardFooter>
      </form>
    </Card>
  );
}
