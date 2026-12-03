import { type FC, useEffect, useState } from "react"
import { CheckCircle2, Loader2, Plus, RotateCcw, Trash2, XCircle } from "lucide-react"
import type {
  AiChatMarketFeed,
  AiChatMarketFeedCheck,
} from "@/utils/types/aiChat.ts"
import { Button } from "@/components/ui/button.tsx"
import { Input } from "@/components/ui/input.tsx"
import { Label } from "@/components/ui/label.tsx"

/** Stejný limit jako na backendu (RssNewsSource::MAX_FEEDS). */
const MAX_FEEDS = 15

/**
 * Seznam RSS zdrojů, ze kterých model vybírá zprávy pro denní přehled.
 * Po uložení backend každý zdroj jednou stáhne a vrátí počet článků nebo chybu.
 */
export const MarketFeedsEditor: FC<{
  feeds: AiChatMarketFeed[]
  custom: boolean
  saving: boolean
  check: AiChatMarketFeedCheck[] | null
  onSave: (feeds: AiChatMarketFeed[] | null) => void
}> = ({ feeds, custom, saving, check, onSave }) => {
  const [rows, setRows] = useState<AiChatMarketFeed[]>(feeds)
  useEffect(() => setRows(feeds), [feeds])

  const dirty = JSON.stringify(rows) !== JSON.stringify(feeds)
  const update = (index: number, field: keyof AiChatMarketFeed, value: string) =>
    setRows((r) => r.map((row, i) => (i === index ? { ...row, [field]: value } : row)))

  return (
    <section className="space-y-4 rounded-lg border border-border bg-card p-5 text-sm">
      <div>
        <h2 className="text-base font-semibold">Zdroje zpráv (RSS)</h2>
        <p className="max-w-3xl text-muted-foreground">
          Z každého zdroje se bere nejvýš 15 nejnovějších článků za posledních 7
          dní. Změna se projeví při příštím generování přehledu.{" "}
          {custom ? "Používá se vlastní seznam." : "Používá se výchozí seznam."}
        </p>
      </div>

      <form
        className="space-y-2"
        onSubmit={(e) => {
          e.preventDefault()
          onSave(rows)
        }}
      >
        {rows.map((row, index) => {
          const result = check?.find((c) => c.url === row.url && c.name === row.name)
          return (
            <div
              // biome-ignore lint/suspicious/noArrayIndexKey: rows have no stable id while being edited
              key={index}
              className="grid items-start gap-2 sm:grid-cols-[12rem_1fr_auto]"
            >
              <div>
                <Label htmlFor={`feed-name-${index}`} className="sr-only">
                  Název zdroje {index + 1}
                </Label>
                <Input
                  id={`feed-name-${index}`}
                  placeholder="Název"
                  value={row.name}
                  maxLength={60}
                  required
                  onChange={(e) => update(index, "name", e.target.value)}
                />
              </div>
              <div className="min-w-0 space-y-1">
                <Label htmlFor={`feed-url-${index}`} className="sr-only">
                  Adresa RSS zdroje {index + 1}
                </Label>
                <Input
                  id={`feed-url-${index}`}
                  type="url"
                  placeholder="https://…/rss"
                  value={row.url}
                  maxLength={500}
                  required
                  onChange={(e) => update(index, "url", e.target.value)}
                />
                {result &&
                  (result.error ? (
                    <p className="flex items-center gap-1 text-xs text-destructive dark:text-red-400">
                      <XCircle className="size-3.5 shrink-0" />
                      Nepodařilo se načíst: {result.error}
                    </p>
                  ) : (
                    <p className="flex items-center gap-1 text-xs text-emerald-700 dark:text-emerald-400">
                      <CheckCircle2 className="size-3.5 shrink-0" />
                      Načteno {result.articles} článků
                    </p>
                  ))}
              </div>
              <Button
                type="button"
                size="icon"
                variant="ghost"
                aria-label={`Odebrat zdroj ${row.name || index + 1}`}
                disabled={rows.length <= 1}
                onClick={() => setRows((r) => r.filter((_, i) => i !== index))}
              >
                <Trash2 className="size-4" />
              </Button>
            </div>
          )
        })}

        <div className="flex flex-wrap gap-2 pt-2">
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={rows.length >= MAX_FEEDS}
            onClick={() => setRows((r) => [...r, { name: "", url: "" }])}
          >
            <Plus className="size-4" />
            Přidat zdroj
          </Button>
          <Button type="submit" size="sm" disabled={saving || !dirty}>
            {saving && <Loader2 className="size-4 animate-spin" />}
            {saving ? "Ukládám a zkouším…" : "Uložit zdroje"}
          </Button>
          {dirty && (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              disabled={saving}
              onClick={() => setRows(feeds)}
            >
              Zrušit změny
            </Button>
          )}
          {custom && (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              disabled={saving}
              onClick={() => onSave(null)}
            >
              <RotateCcw className="size-4" />
              Obnovit výchozí
            </Button>
          )}
        </div>
      </form>
    </section>
  )
}
