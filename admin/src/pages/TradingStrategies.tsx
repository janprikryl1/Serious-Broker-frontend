import { useState, type FC } from "react"
import { toCzechDateFormat } from "@/utils/functions/dateFunctions.ts"
import {
  coinsText,
  formatEur,
  lookOf,
  reasonText,
  STRATEGIES,
  scheduleText,
  userName,
} from "@/utils/functions/tradingTexts.ts"
import { useTradingUsers } from "@/utils/hooks/useTradingUsers.ts"
import type { TradingUser } from "@/utils/types/trading.ts"
import { Notice } from "@/components/aiChat/AiChatShared.tsx"
import { StateCell } from "@/components/trading/StateCell.tsx"
import { TradingHeader } from "@/components/trading/TradingHeader.tsx"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select.tsx"
import { Skeleton } from "@/components/ui/skeleton.tsx"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table.tsx"

const EVERYBODY = "all"

const StrategyTable: FC<{ users: TradingUser[] }> = ({ users }) => (
  <Table>
    <TableHeader>
      <TableRow>
        <TableHead>Uživatel</TableHead>
        <TableHead>Strategie</TableHead>
        <TableHead>Částka a termín</TableHead>
        <TableHead>Mince</TableHead>
        <TableHead>Semafory</TableHead>
        <TableHead>Stav</TableHead>
        <TableHead>Další termín</TableHead>
        <TableHead className="text-right">Obchodů</TableHead>
      </TableRow>
    </TableHeader>
    <TableBody>
      {users.flatMap((user) =>
        user.strategies.map((strategy) => (
          <TableRow key={strategy.id}>
            <TableCell className="align-top font-medium">{userName(user.nickname, user.user_id)}</TableCell>
            <TableCell className="align-top whitespace-normal">
              {strategy.name}
              <p className="text-xs text-muted-foreground">
                {strategy.source === "plan" ? "investiční plán" : "jednoduchý formulář"}
              </p>
            </TableCell>
            <TableCell className="align-top whitespace-normal">
              {formatEur(strategy.amount_eur)}
              <p className="text-xs text-muted-foreground">{scheduleText(strategy)}</p>
            </TableCell>
            <TableCell className="min-w-40 align-top whitespace-normal">{coinsText(strategy.coins)}</TableCell>
            <TableCell className="align-top whitespace-normal">
              {strategy.buy_light_name && <p>nákup: {strategy.buy_light_name}</p>}
              {strategy.sell_light_name && <p>prodej: {strategy.sell_light_name}</p>}
              {!strategy.buy_light_name && !strategy.sell_light_name && "bez semaforů"}
            </TableCell>
            <StateCell look={lookOf(STRATEGIES, strategy.status)} detail={reasonText(strategy.status_reason)} />
            <TableCell className="align-top">
              {strategy.next_slot_utc ? toCzechDateFormat(strategy.next_slot_utc) : "-"}
            </TableCell>
            <TableCell className="text-right align-top">{strategy.trades}</TableCell>
          </TableRow>
        )),
      )}
    </TableBody>
  </Table>
)

/** What each user has set up to be traded. */
export const TradingStrategies: FC = () => {
  const [userId, setUserId] = useState<number | null>(null)
  const { data: users, isError, isPending } = useTradingUsers()
  const visibleUsers = users ? (userId === null ? users : users.filter((user) => user.user_id === userId)) : []

  return (
    <div className="space-y-6">
      <TradingHeader title="Strategie" description="Co, za kolik a kdy se uživatelům obchoduje" />
      {isPending && <Skeleton className="h-24 w-full" />}
      {isError && <Notice tone="error">Strategie se nepodařilo načíst.</Notice>}
      {users && (
        <section className="space-y-3 rounded-lg border border-border bg-card p-5">
          {users.length > 0 && (
            <Select
              value={userId === null ? EVERYBODY : String(userId)}
              onValueChange={(value) => setUserId(value === EVERYBODY ? null : Number(value))}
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

          {visibleUsers.some((user) => user.strategies.length > 0) ? (
            <StrategyTable users={visibleUsers} />
          ) : (
            <p className="text-sm text-muted-foreground">
              {userId === null
                ? "Zatím žádné. Uživatel ji vytvoří na webu zapnutím plánu nebo jednoduchým formulářem."
                : "Vybraný uživatel zatím nemá žádné strategie."}
            </p>
          )}
        </section>
      )}
    </div>
  )
}
