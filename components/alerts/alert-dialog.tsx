"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { DEFAULT_ALERT_COOLDOWN_MINUTES } from "@/lib/constants";
import { createAlert, updateAlert } from "@/lib/actions/alert.actions";
import {
  createAlertSchema,
  type CreateAlertInput,
} from "@/lib/validators/alert";
import type { AlertDTO } from "@/types";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";

interface AlertDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingAlert?: AlertDTO | null;
  defaultSymbol?: string;
  defaultName?: string;
  onSaved: (alert: AlertDTO, isEdit: boolean) => void;
}

export function AlertDialog({
  open,
  onOpenChange,
  editingAlert,
  defaultSymbol = "",
  defaultName = "",
  onSaved,
}: AlertDialogProps) {
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<CreateAlertInput>({
    resolver: zodResolver(createAlertSchema),
    defaultValues: {
      symbol: editingAlert?.symbol ?? defaultSymbol,
      name: editingAlert?.name ?? defaultName,
      type: editingAlert?.type ?? "PRICE",
      condition: editingAlert?.condition ?? "ABOVE",
      threshold: editingAlert?.threshold ?? 100,
      frequency: editingAlert?.frequency ?? "ONCE",
      cooldownMinutes:
        editingAlert?.cooldownMinutes ?? DEFAULT_ALERT_COOLDOWN_MINUTES,
    },
  });

  useEffect(() => {
    if (open) {
      setServerError(null);
      reset({
        symbol: editingAlert?.symbol ?? defaultSymbol,
        name: editingAlert?.name ?? defaultName,
        type: editingAlert?.type ?? "PRICE",
        condition: editingAlert?.condition ?? "ABOVE",
        threshold: editingAlert?.threshold ?? 100,
        frequency: editingAlert?.frequency ?? "ONCE",
        cooldownMinutes:
          editingAlert?.cooldownMinutes ?? DEFAULT_ALERT_COOLDOWN_MINUTES,
      });
    }
  }, [open, editingAlert, defaultSymbol, defaultName, reset]);

  const alertType = watch("type");
  const frequency = watch("frequency");

  async function onSubmit(values: CreateAlertInput) {
    setServerError(null);
    const res = editingAlert
      ? await updateAlert({ ...values, id: editingAlert.id })
      : await createAlert(values);

    if (!res.success) {
      setServerError(res.error);
      return;
    }

    onSaved(res.data, Boolean(editingAlert));
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogHeader>
        <DialogTitle>
          {editingAlert ? "Edit Price Alert" : "Create Price Alert"}
        </DialogTitle>
        <DialogDescription>
          Evaluated every 5 minutes during US market hours via Inngest.
        </DialogDescription>
      </DialogHeader>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        {serverError && (
          <div
            role="alert"
            className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive"
          >
            {serverError}
          </div>
        )}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="alert-symbol">Ticker Symbol</Label>
            <Input
              id="alert-symbol"
              placeholder="AAPL"
              {...register("symbol")}
            />
            {errors.symbol && (
              <p className="text-xs text-destructive">{errors.symbol.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="alert-name">Company Name</Label>
            <Input
              id="alert-name"
              placeholder="Apple Inc."
              {...register("name")}
            />
            {errors.name && (
              <p className="text-xs text-destructive">{errors.name.message}</p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="alert-type">Alert Type</Label>
            <Select id="alert-type" {...register("type")}>
              <option value="PRICE">Price (USD)</option>
              <option value="PERCENT_CHANGE">Percent Change (%)</option>
              <option value="VOLUME_SPIKE">Volume Spike (x Avg)</option>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="alert-condition">Condition</Label>
            <Select id="alert-condition" {...register("condition")}>
              <option value="ABOVE">
                {alertType === "PERCENT_CHANGE"
                  ? "Gain ≥ +Threshold%"
                  : "Above or Equal (≥)"}
              </option>
              <option value="BELOW">
                {alertType === "PERCENT_CHANGE"
                  ? "Drop ≤ -Threshold%"
                  : "Below or Equal (≤)"}
              </option>
            </Select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="alert-threshold">
              {alertType === "PRICE"
                ? "Target Price ($)"
                : alertType === "PERCENT_CHANGE"
                  ? "Percent Magnitude (%)"
                  : "Volume Multiplier (x)"}
            </Label>
            <Input
              id="alert-threshold"
              type="number"
              step="any"
              {...register("threshold", { valueAsNumber: true })}
            />
            {errors.threshold && (
              <p className="text-xs text-destructive">
                {errors.threshold.message}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="alert-frequency">Frequency</Label>
            <Select id="alert-frequency" {...register("frequency")}>
              <option value="ONCE">Once (auto-pause)</option>
              <option value="DAILY">Once per day</option>
              <option value="ALWAYS">Always (with cooldown)</option>
            </Select>
          </div>
        </div>

        {frequency === "ALWAYS" && (
          <div className="space-y-1.5">
            <Label htmlFor="alert-cooldown">Cooldown (minutes)</Label>
            <Input
              id="alert-cooldown"
              type="number"
              min={5}
              max={1440}
              {...register("cooldownMinutes", { valueAsNumber: true })}
            />
            {errors.cooldownMinutes && (
              <p className="text-xs text-destructive">
                {errors.cooldownMinutes.message}
              </p>
            )}
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : editingAlert ? (
              "Save Changes"
            ) : (
              "Create Alert"
            )}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
