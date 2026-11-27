"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { BellPlus, Pencil, Trash2 } from "lucide-react";
import { deleteAlert, toggleAlert } from "@/lib/actions/alert.actions";
import type { AlertDTO, AlertEventDTO } from "@/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { AlertDialog } from "@/components/alerts/alert-dialog";
import { AlertHistoryList } from "@/components/alerts/alert-history-list";

interface AlertsClientProps {
  initialAlerts: AlertDTO[];
  initialHistory: AlertEventDTO[];
  prefillSymbol?: string;
  prefillName?: string;
}

export function AlertsClient({
  initialAlerts,
  initialHistory,
  prefillSymbol = "",
  prefillName = "",
}: AlertsClientProps) {
  const [alerts, setAlerts] = useState(initialAlerts);
  const [dialogOpen, setDialogOpen] = useState(Boolean(prefillSymbol));
  const [editingAlert, setEditingAlert] = useState<AlertDTO | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  function handleSaved(saved: AlertDTO, isEdit: boolean) {
    if (isEdit) {
      setAlerts((prev) => prev.map((a) => (a.id === saved.id ? saved : a)));
    } else {
      setAlerts((prev) => [saved, ...prev]);
    }
  }

  function handleToggle(alert: AlertDTO, nextActive: boolean) {
    setError(null);
    startTransition(async () => {
      const res = await toggleAlert({ id: alert.id, isActive: nextActive });
      if (!res.success) {
        setError(res.error);
        return;
      }
      setAlerts((prev) =>
        prev.map((a) => (a.id === alert.id ? res.data : a))
      );
    });
  }

  function handleDelete(id: string) {
    setError(null);
    startTransition(async () => {
      const res = await deleteAlert(id);
      if (!res.success) {
        setError(res.error);
        return;
      }
      setAlerts((prev) => prev.filter((a) => a.id !== id));
    });
  }

  function openCreate() {
    setEditingAlert(null);
    setDialogOpen(true);
  }

  function openEdit(alert: AlertDTO) {
    setEditingAlert(alert);
    setDialogOpen(true);
  }

  return (
    <div className="space-y-6">
      {error && (
        <div
          role="alert"
          className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          {error}
        </div>
      )}

      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-3">
          <CardTitle className="text-base">
            Configured Alerts ({alerts.filter((a) => a.isActive).length}/25 active)
          </CardTitle>
          <Button size="sm" onClick={openCreate}>
            <BellPlus className="h-4 w-4" />
            New Alert
          </Button>
        </CardHeader>

        <CardContent>
          {alerts.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border py-12 text-center">
              <p className="text-sm font-medium text-foreground">
                No price alerts configured
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Create an alert to receive automated email notifications when a
                price, percent change, or volume threshold triggers.
              </p>
              <Button onClick={openCreate} size="sm" className="mt-4">
                Create your first alert
              </Button>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Active</TableHead>
                  <TableHead>Symbol</TableHead>
                  <TableHead>Rule</TableHead>
                  <TableHead>Frequency</TableHead>
                  <TableHead>Triggers</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {alerts.map((alert) => (
                  <TableRow key={alert.id}>
                    <TableCell>
                      <Switch
                        checked={alert.isActive}
                        onCheckedChange={(checked) =>
                          handleToggle(alert, checked)
                        }
                        aria-label={`Toggle alert for ${alert.symbol}`}
                      />
                    </TableCell>
                    <TableCell>
                      <Link
                        href={`/stocks/${alert.symbol}`}
                        className="font-mono font-semibold hover:text-primary"
                      >
                        {alert.symbol}
                      </Link>
                      <p className="max-w-[160px] truncate text-xs text-muted-foreground">
                        {alert.name}
                      </p>
                    </TableCell>
                    <TableCell className="font-mono text-xs">
                      {alert.type} {alert.condition}{" "}
                      {alert.type === "PRICE"
                        ? `$${alert.threshold}`
                        : alert.type === "PERCENT_CHANGE"
                          ? `${alert.threshold}%`
                          : `${alert.threshold}x`}
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary">{alert.frequency}</Badge>
                    </TableCell>
                    <TableCell className="font-mono text-xs">
                      {alert.triggerCount}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex items-center gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => openEdit(alert)}
                          aria-label={`Edit alert for ${alert.symbol}`}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDelete(alert.id)}
                          aria-label={`Delete alert for ${alert.symbol}`}
                          className="text-muted-foreground hover:text-destructive"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <AlertHistoryList events={initialHistory} />

      <AlertDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        editingAlert={editingAlert}
        defaultSymbol={prefillSymbol}
        defaultName={prefillName}
        onSaved={handleSaved}
      />
    </div>
  );
}
