import { Mail, MailX } from "lucide-react";
import type { AlertEventDTO } from "@/types";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export function AlertHistoryList({ events }: { events: AlertEventDTO[] }) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">Trigger History</CardTitle>
      </CardHeader>
      <CardContent>
        {events.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            No alerts have triggered yet.
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Symbol</TableHead>
                <TableHead>Observed</TableHead>
                <TableHead>Threshold</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Triggered At</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {events.map((ev) => (
                <TableRow key={ev.id}>
                  <TableCell className="font-mono font-semibold">
                    {ev.symbol}
                  </TableCell>
                  <TableCell className="font-mono text-xs">
                    {ev.observedValue.toFixed(2)}
                  </TableCell>
                  <TableCell className="font-mono text-xs">
                    {ev.threshold.toFixed(2)}
                  </TableCell>
                  <TableCell>
                    {ev.emailSent ? (
                      <Badge variant="bullish" className="gap-1">
                        <Mail className="h-3 w-3" />
                        Sent
                      </Badge>
                    ) : (
                      <Badge variant="neutral" className="gap-1">
                        <MailX className="h-3 w-3" />
                        Skipped
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {new Date(ev.triggeredAt).toLocaleString()}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
