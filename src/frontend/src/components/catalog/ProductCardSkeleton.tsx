import { Card, CardContent, CardFooter } from "@/components/ui/card";

export function ProductCardSkeleton() {
  return (
    <Card className="flex h-full flex-col overflow-hidden border-border bg-surface py-0 shadow-xs">
      <div className="aspect-[4/3] w-full animate-pulse bg-muted" />
      <CardContent className="flex flex-1 flex-col gap-2.5 p-4">
        <div className="h-3.5 w-24 animate-pulse rounded bg-muted" />
        <div className="h-5 w-4/5 animate-pulse rounded bg-muted" />
        <div className="h-4 w-full animate-pulse rounded bg-muted" />
        <div className="h-4 w-2/3 animate-pulse rounded bg-muted" />
        <div className="mt-auto pt-2">
          <div className="h-6 w-32 animate-pulse rounded bg-muted" />
        </div>
      </CardContent>
      <CardFooter className="grid grid-cols-2 gap-2 border-t border-border bg-page/50 p-3">
        <div className="h-8 w-full animate-pulse rounded-lg bg-muted" />
        <div className="h-8 w-full animate-pulse rounded-lg bg-muted" />
      </CardFooter>
    </Card>
  );
}