import type { FC } from "react"
import { toCzechDateFormat } from "@/utils/functions/dateFunctions.ts"
import {
  CONNECTIONS,
  formatEur,
  lookOf,
  reasonText,
  userName,
} from "@/utils/functions/tradingTexts.ts"
import { useTradingUsers } from "@/utils/hooks/useTradingUsers.ts"
import type { TradingUser } from "@/utils/types/trading.ts"
import { Notice } from "@/components/aiChat/AiChatShared.tsx"
import { StateCell } from "@/components/trading/StateCell.tsx"
import { TradingHeader } from "@/components/trading/TradingHeader.tsx"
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

/** Who has automatic trading set up, and in what state. */
export const TradingUsers: FC = () => {
  const { data: users, isError, isPending } = useTradingUsers()

  return (
    <div className="space-y-6">
      <TradingHeader title="Uživatelé" description="Kdo si nastavil automatické obchodování a v jakém je stavu" />
      {isPending && <Skeleton className="h-24 w-full" />}
      {isError && <Notice tone="error">Uživatele se nepodařilo načíst.</Notice>}
      {users && (
        <section className="rounded-lg border border-border bg-card p-5">
          {users.length === 0 ? (
            <p className="text-sm text-muted-foreground">Zatím si nikdo obchodování nenastavil.</p>
          ) : (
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
      )}
    </div>
  )
}
