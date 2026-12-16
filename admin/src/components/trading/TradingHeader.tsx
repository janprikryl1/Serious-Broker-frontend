import type { FC } from "react"
import { useIsFetching, useQueryClient } from "@tanstack/react-query"
import { RefreshCw } from "lucide-react"
import { Button } from "@/components/ui/button.tsx"
import { cn } from "@/lib/utils.ts"

const TRADING_QUERIES = { queryKey: ["admin", "trading"] }

export const TradingHeader: FC<{ title: string; description: string }> = ({ title, description }) => {
  const queryClient = useQueryClient()
  const isFetching = useIsFetching(TRADING_QUERIES) > 0

  return (
    <header className="flex flex-wrap items-start justify-between gap-4">
      <div>
        <h1 className="text-2xl font-semibold">{title}</h1>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      <Button
        variant="outline"
        size="sm"
        onClick={() => void queryClient.invalidateQueries(TRADING_QUERIES)}
        disabled={isFetching}
      >
        <RefreshCw className={cn("size-4", isFetching && "animate-spin")} />
        Obnovit
      </Button>
    </header>
  )
}
