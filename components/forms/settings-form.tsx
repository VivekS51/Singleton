"use client";

import { useState, useTransition } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";
import { PREFERRED_INDUSTRIES, RISK_TOLERANCES } from "@/lib/constants";
import { updatePreferences } from "@/lib/actions/preferences.actions";
import type { RiskProfile, UserPreferencesDTO } from "@/types";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";

const COMMON_TIMEZONES = [
  "America/New_York",
  "America/Chicago",
  "America/Denver",
  "America/Los_Angeles",
  "Europe/London",
  "Europe/Berlin",
  "Asia/Tokyo",
  "UTC",
];

export function SettingsForm({
  initialPreferences,
}: {
  initialPreferences: UserPreferencesDTO;
}) {
  const [emailAlerts, setEmailAlerts] = useState(initialPreferences.emailAlerts);
  const [dailyDigest, setDailyDigest] = useState(initialPreferences.dailyDigest);
  const [earningsNotifications, setEarningsNotifications] = useState(
    initialPreferences.earningsNotifications
  );
  const [digestHourUtc, setDigestHourUtc] = useState(
    initialPreferences.digestHourUtc
  );
  const [timezone, setTimezone] = useState(initialPreferences.timezone);
  const [riskProfile, setRiskProfile] = useState<RiskProfile>(
    initialPreferences.riskProfile ?? "MODERATE"
  );
  const [favoriteIndustries, setFavoriteIndustries] = useState<string[]>(
    initialPreferences.favoriteIndustries
  );
  const [status, setStatus] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);
  const [isPending, startTransition] = useTransition();

  function toggleIndustry(industry: string) {
    setFavoriteIndustries((prev) =>
      prev.includes(industry)
        ? prev.filter((item) => item !== industry)
        : [...prev, industry]
    );
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setStatus(null);
    startTransition(async () => {
      const res = await updatePreferences({
        emailAlerts,
        dailyDigest,
        earningsNotifications,
        digestHourUtc,
        timezone,
        favoriteIndustries,
        riskProfile,
      });

      if (res.success) {
        setStatus({
          type: "success",
          message: "Notification and digest preferences saved.",
        });
      } else {
        setStatus({
          type: "error",
          message: res.error,
        });
      }
    });
  }

  return (
    <form onSubmit={handleSave} className="space-y-6">
      {status && (
        <div
          role={status.type === "error" ? "alert" : "status"}
          className={`flex items-center gap-2 rounded-lg border px-4 py-3 text-sm ${
            status.type === "success"
              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
              : "border-destructive/40 bg-destructive/10 text-destructive"
          }`}
        >
          {status.type === "success" && <CheckCircle2 className="h-4 w-4" />}
          {status.message}
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Email Notifications</CardTitle>
          <CardDescription>
            Control which background Inngest notifications Singleton sends to
            your inbox.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <Label htmlFor="pref-email-alerts">Price &amp; Volume Alerts</Label>
              <p className="text-xs text-muted-foreground">
                Receive emails when your active alert rules trigger.
              </p>
            </div>
            <Switch
              id="pref-email-alerts"
              checked={emailAlerts}
              onCheckedChange={setEmailAlerts}
            />
          </div>

          <div className="flex items-center justify-between gap-4 border-t border-border/60 pt-4">
            <div>
              <Label htmlFor="pref-daily-digest">AI Daily Market Digest</Label>
              <p className="text-xs text-muted-foreground">
                Gemini-powered summary of your watchlist and top headlines.
              </p>
            </div>
            <Switch
              id="pref-daily-digest"
              checked={dailyDigest}
              onCheckedChange={setDailyDigest}
            />
          </div>

          <div className="flex items-center justify-between gap-4 border-t border-border/60 pt-4">
            <div>
              <Label htmlFor="pref-earnings">Earnings Notifications</Label>
              <p className="text-xs text-muted-foreground">
                Advance notice 1–3 days before watched companies report.
              </p>
            </div>
            <Switch
              id="pref-earnings"
              checked={earningsNotifications}
              onCheckedChange={setEarningsNotifications}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Schedule &amp; Profile</CardTitle>
          <CardDescription>
            Customize digest delivery hour (UTC) and AI personalization context.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="digest-hour">Digest Hour (UTC)</Label>
              <Select
                id="digest-hour"
                value={String(digestHourUtc)}
                onChange={(e) => setDigestHourUtc(Number(e.target.value))}
              >
                {Array.from({ length: 24 }, (_, hr) => (
                  <option key={hr} value={hr}>
                    {String(hr).padStart(2, "0")}:00 UTC
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="timezone">Timezone</Label>
              <Input
                id="timezone"
                list="common-timezones"
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
              />
              <datalist id="common-timezones">
                {COMMON_TIMEZONES.map((tz) => (
                  <option key={tz} value={tz} />
                ))}
              </datalist>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="risk-profile">Risk Profile</Label>
              <Select
                id="risk-profile"
                value={riskProfile}
                onChange={(e) => setRiskProfile(e.target.value as RiskProfile)}
              >
                {RISK_TOLERANCES.map((r) => (
                  <option key={r} value={r}>
                    {r.charAt(0) + r.slice(1).toLowerCase()}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <div className="space-y-2 pt-2">
            <Label>Favorite Industries</Label>
            <div className="flex flex-wrap gap-2">
              {PREFERRED_INDUSTRIES.map((industry) => {
                const selected = favoriteIndustries.includes(industry);
                return (
                  <button
                    key={industry}
                    type="button"
                    onClick={() => toggleIndustry(industry)}
                    aria-pressed={selected}
                    className={`rounded-md border px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                      selected
                        ? "border-primary/50 bg-primary/15 text-primary"
                        : "border-border bg-muted/40 text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {industry}
                  </button>
                );
              })}
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button type="submit" disabled={isPending}>
          {isPending ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Saving preferences...
            </>
          ) : (
            "Save Preferences"
          )}
        </Button>
      </div>
    </form>
  );
}
