import { Skeleton } from "@/components/ui/skeleton";

export default function StockDetailLoading() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-32 rounded-xl" />
      <Skeleton className="h-[430px] rounded-xl" />
      <Skeleton className="h-44 rounded-xl" />
    </div>
  );
}
