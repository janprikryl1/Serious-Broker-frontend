import { useState, type FC } from "react"
import { keepPreviousData, useQuery } from "@tanstack/react-query"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { getTradingOrders } from "@/utils/api/tradingService.ts"
import { toCzechDateFormat } from "@/utils/functions/dateFunctions.ts"
import { formatEur, lightText, orderLook, reasonText, userName } from "@/utils/functions/tradingTexts.ts"
import { useTradingUsers } from "@/utils/hooks/useTradingUsers.ts"
import type { TradingOrderItem } from "@/utils/types/trading.ts"
import { Notice } from "@/components/aiChat/AiChatShared.tsx"
import { StateCell } from "@/components/trading/StateCell.tsx"
import { TradingHeader } from "@/components/trading/TradingHeader.tsx"
import { Button } from "@/components/ui/button.tsx"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select.tsx"
import { Skeleton } from "@/components/ui/skeleton.tsx"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table.tsx"

const EVERYBODY = "all"

const formatNumber = (value: number) => value.toLocaleString("cs-CZ", { maximumSignificantDigits: 8 })

const OrderRow: FC<{ item: TradingOrderItem }> = ({ item }) => (
  <TableRow>
    <TableCell className="align-top">{toCzechDateFormat(item.slot_utc)}</TableCell>
    <TableCell className="align-top font-medium">{userName(item.nickname, item.user_id)}</TableCell>
    <TableCell className="align-top whitespace-normal">{item.strategy_name}</TableCell>
    <TableCell className="align-top">
      {item.side ? `${item.side === "buy" ? "nákup" : "prodej"} ${item.asset_label}` : "celý termín"}
    </TableCell>
    <TableCell className="text-right align-top">
      {item.requested_eur === null ? "-" : formatEur(item.requested_eur)}
    </TableCell>
    <TableCell className="text-right align-top">
      {item.filled_base ? (
        <>
          {formatEur(item.filled_quote_eur ?? 0)}
          <p className="text-xs text-muted-foreground">
            {formatNumber(item.filled_base)} {item.asset_label}
            {item.avg_price !== null && ` za ${formatNumber(item.avg_price)} €`}
          </p>
          {!!item.fee && (
            <p className="text-xs text-muted-foreground">
              poplatek {formatNumber(item.fee)} {item.fee_currency}
            </p>
          )}
        </>
      ) : (
        "-"
      )}
    </TableCell>
    <StateCell
      look={orderLook(item.state)}
      detail={[item.reason === "light" && item.light_rule ? "" : reasonText(item.reason), lightText(item)]
        .filter(Boolean)
        .join("; ")}
    />
  </TableRow>
)

/** What was traded for whom, including skipped and failed attempts. */
export const TradingOrders: FC = () => {
  const [page, setPage] = useState(1)
  const [userId, setUserId] = useState<number | null>(null)
  const { data: users } = useTradingUsers()
  const { data, isError, isPending } = useQuery({
    queryKey: ["admin", "trading", "orders", userId, page],
    queryFn: () => getTradingOrders(page, userId),
    placeholderData: keepPreviousData,
    refetchInterval: 30_000,
    retry: false,
  })
  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.per_page)) : 1

  return (
    <div className="space-y-6">
      <TradingHeader title="Obchody" description="Pokyny všech uživatelů, i přeskočené a nepovedené" />
      <section className="space-y-3 rounded-lg border border-border bg-card p-5">
          {users && users.length > 0 && (
            <Select
              value={userId === null ? EVERYBODY : String(userId)}
              onValueChange={(value) => {
                setUserId(value === EVERYBODY ? null : Number(value))
                setPage(1)
              }}
            >
              <SelectTrigger aria-label="Uživatel" className="w-56">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={EVERYBODY}>Všichni uživatelé</SelectItem>
                {users.map((user) => (
                  <SelectItem key={user.user_id} value={String(user.user_id)}>
                    {userName(user.nickname, user.user_id)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}

        {isPending && <Skeleton className="h-24 w-full" />}
        {isError && <Notice tone="error">Obchody se nepodařilo načíst.</Notice>}
        {data?.total === 0 && <p className="text-sm text-muted-foreground">Zatím žádné obchody.</p>}
        {data && data.items.length > 0 && (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Termín</TableHead>
                <TableHead>Uživatel</TableHead>
                <TableHead>Strategie</TableHead>
                <TableHead>Pokyn</TableHead>
                <TableHead className="text-right">Zadáno</TableHead>
                <TableHead className="text-right">Provedeno</TableHead>
                <TableHead>Výsledek</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.items.map((item) => (
                <OrderRow key={`${item.kind}-${item.item_id}`} item={item} />
              ))}
            </TableBody>
          </Table>
        )}

        {totalPages > 1 && (
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground">
              Stránka {page} z {totalPages}
            </p>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                <ChevronLeft className="size-4" />
                Předchozí
              </Button>
              <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>
                Další
                <ChevronRight className="size-4" />
              </Button>
            </div>
          </div>
        )}
      </section>
    </div>
  )
}
