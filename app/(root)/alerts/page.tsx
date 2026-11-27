import type { Metadata } from "next";
import { getAlertHistory, listAlerts } from "@/lib/actions/alert.actions";
import { AlertsClient } from "@/components/alerts/alerts-client";

export const metadata: Metadata = {
  title: "Price Alerts",
};

export default async function AlertsPage({
  searchParams,
}: {
  searchParams: Promise<{ symbol?: string; name?: string }>;
}) {
  const [alertsRes, historyRes, params] = await Promise.all([
    listAlerts(),
    getAlertHistory(),
    searchParams,
  ]);

  const alerts = alertsRes.success ? alertsRes.data : [];
  const history = historyRes.success ? historyRes.data : [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Price Alerts</h1>
        <p className="text-sm text-muted-foreground">
          Automate price, percent-change, and volume-spike notifications via
          background monitoring.
        </p>
      </div>

      <AlertsClient
        initialAlerts={alerts}
        initialHistory={history}
        prefillSymbol={params.symbol?.toUpperCase()}
        prefillName={params.name}
      />
    </div>
  );
}
