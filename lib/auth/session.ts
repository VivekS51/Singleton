import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getAuth } from "@/lib/auth/auth";

export interface AuthenticatedUser {
  id: string;
  email: string;
  name: string;
  image?: string | null;
  country?: string;
  investmentGoals?: string;
  riskTolerance?: string;
  preferredIndustry?: string;
}

export const getSession = cache(async () => {
  const auth = await getAuth();
  const session = await auth.api.getSession({
    headers: await headers(),
  });
  return session;
});

export async function requireUser(): Promise<AuthenticatedUser> {
  const session = await getSession();
  if (!session?.user) {
    redirect("/sign-in");
  }
  const user = session.user as AuthenticatedUser;
  return user;
}

export async function getApiUser(): Promise<AuthenticatedUser | null> {
  const session = await getSession();
  if (!session?.user) {
    return null;
  }
  return session.user as AuthenticatedUser;
}
