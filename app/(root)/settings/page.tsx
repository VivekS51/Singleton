import type { Metadata } from "next";
import { getPreferences } from "@/lib/actions/preferences.actions";
import { SettingsForm } from "@/components/forms/settings-form";

export const metadata: Metadata = {
  title: "Settings",
};

export default async function SettingsPage() {
  const res = await getPreferences();

  if (!res.success) {
    return (
      <div className="rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">
        {res.error}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
        <p className="text-sm text-muted-foreground">
          Manage your email alerts, daily AI digest schedule, and investment
          profile.
        </p>
      </div>

      <SettingsForm initialPreferences={res.data} />
    </div>
  );
}
