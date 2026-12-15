import type { FC } from "react"
import { toCzechDateFormat } from "@/utils/functions/dateFunctions.ts"
import {
  CONNECTIONS,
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
import { Skeleton } from "@/components/ui/skeleton.tsx"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table.tsx"

const limitsText = ({ settings }: TradingUser) =>
  settings ? `${formatEur(settings.max_order_eur)} na obchod, ${formatEur(settings.max_daily_eur)} denně` : "výchozí"

const UserRow: FC<{ user: TradingUser }> = ({ user }) => {
  const { connection, settings, strategies } = user
  const sum = (key: "bought_eur" | "sold_eur") => strategies.reduce((total, strategy) => total + strategy[key], 0)
  const isPaused = settings?.paused ?? false

  return (
    <TableRow>
      <TableCell className="align-top font-medium">{userName(user.nickname, user.user_id)}</TableCell>
      <StateCell
        look={connection ? lookOf(CONNECTIONS, connection.status) : lookOf(CONNECTIONS, "disconnected")}
        detail={
          connection?.status_reason
            ? reasonText(connection.status_reason)
            : connection && `od ${toCzechDateFormat(connection.verified_at_utc ?? connection.created_at_utc)}`
        }
      />
      <StateCell
        look={isPaused ? { label: "pozastaveno", variant: "secondary" } : { label: "povoleno", variant: "default" }}
        detail={isPaused ? reasonText(settings?.paused_reason ?? null) : undefined}
      />
      <TableCell className="align-top whitespace-normal">{limitsText(user)}</TableCell>
      <TableCell className="text-right align-top">
        {strategies.filter((strategy) => strategy.status === "active").length} z {strategies.length}
      </TableCell>
      <TableCell className="text-right align-top">{formatEur(sum("bought_eur"))}</TableCell>
      <TableCell className="text-right align-top">{formatEur(sum("sold_eur"))}</TableCell>
    </TableRow>
  )
}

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

/** Who has automatic trading set up, and how. */
export const TradingUsers: FC = () => {
  const { data: users, isError, isPending } = useTradingUsers()

  return (
    <>
      <section className="space-y-3 rounded-lg border border-border bg-card p-5">
        <h2 className="text-lg font-semibold">Uživatelé</h2>
        {isPending && <Skeleton className="h-24 w-full" />}
        {isError && <Notice tone="error">Uživatele se nepodařilo načíst.</Notice>}
        {users?.length === 0 && (
          <p className="text-sm text-muted-foreground">Zatím si nikdo obchodování nenastavil.</p>
        )}
        {users && users.length > 0 && (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Uživatel</TableHead>
                <TableHead>Revolut X</TableHead>
                <TableHead>Obchodování</TableHead>
                <TableHead>Limity</TableHead>
                <TableHead className="text-right">Aktivní strategie</TableHead>
                <TableHead className="text-right">Nakoupeno</TableHead>
                <TableHead className="text-right">Prodáno</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map((user) => (
                <UserRow key={user.user_id} user={user} />
              ))}
            </TableBody>
          </Table>
        )}
      </section>

      {users && users.length > 0 && (
        <section className="space-y-3 rounded-lg border border-border bg-card p-5">
          <h2 className="text-lg font-semibold">Nastavené strategie</h2>
          {users.some((user) => user.strategies.length > 0) ? (
            <StrategyTable users={users} />
          ) : (
            <p className="text-sm text-muted-foreground">
              Zatím žádné. Uživatel ji vytvoří na webu zapnutím plánu nebo jednoduchým formulářem.
            </p>
          )}
        </section>
      )}
    </>
  )
}
