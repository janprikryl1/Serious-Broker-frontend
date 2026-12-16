import type { FC } from "react"
import type { TradingLook } from "@/utils/functions/tradingTexts.ts"
import { Badge } from "@/components/ui/badge.tsx"
import { TableCell } from "@/components/ui/table.tsx"

export const StateCell: FC<{ look: TradingLook; detail?: string | null }> = ({ look, detail }) => (
  <TableCell className="align-top whitespace-normal">
    <Badge variant={look.variant}>{look.label}</Badge>
    {detail && <p className="mt-1 text-xs text-muted-foreground">{detail}</p>}
  </TableCell>
)
