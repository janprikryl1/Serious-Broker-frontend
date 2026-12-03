import { type FC, useState } from "react"
import { Loader2, Plus, Trash2 } from "lucide-react"
import type {
  AiChatMarketBriefItem,
  AiChatMarketBriefTexts,
} from "@/utils/types/aiChat.ts"
import { Button } from "@/components/ui/button.tsx"
import { Input } from "@/components/ui/input.tsx"
import { Label } from "@/components/ui/label.tsx"
import { Textarea } from "@/components/ui/textarea.tsx"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs.tsx"

type Lang = "cs" | "en"
type ListKey = "positives" | "negatives"
type Draft = Record<Lang, AiChatMarketBriefTexts>

/** Stejné limity jako na backendu (MarketBriefService::sanitizeEdit). */
const MAX_ITEMS = 3
const LANGS: { value: Lang; label: string }[] = [
  { value: "cs", label: "Česky" },
  { value: "en", label: "Anglicky" },
]
const LISTS: { key: ListKey; title: string }[] = [
  { key: "positives", title: "Může náladu zlepšit" },
  { key: "negatives", title: "Může náladu zhoršit" },
]
const EMPTY_ITEM: AiChatMarketBriefItem = {
  title: "",
  text: "",
  source_title: "",
  source_url: "",
  date: null,
}

/**
 * Ruční úprava dnešního přehledu: shrnutí a body se zdroji v obou jazycích.
 * Body jde mazat i přidávat (nejvýš tři v seznamu).
 */
export const MarketBriefEditor: FC<{
  initial: Draft
  saving: boolean
  onSave: (draft: Draft) => void
  onCancel: () => void
}> = ({ initial, saving, onSave, onCancel }) => {
  const [draft, setDraft] = useState<Draft>(() => structuredClone(initial))

  const setSummary = (lang: Lang, summary: string) =>
    setDraft((d) => ({ ...d, [lang]: { ...d[lang], summary } }))
  const setItems = (
    lang: Lang,
    key: ListKey,
    update: (items: AiChatMarketBriefItem[]) => AiChatMarketBriefItem[]
  ) =>
    setDraft((d) => ({ ...d, [lang]: { ...d[lang], [key]: update(d[lang][key]) } }))
  const setField = (
    lang: Lang,
    key: ListKey,
    index: number,
    field: keyof AiChatMarketBriefItem,
    value: string
  ) =>
    setItems(lang, key, (items) =>
      items.map((item, i) =>
        i === index
          ? { ...item, [field]: field === "date" && value === "" ? null : value }
          : item
      )
    )

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault()
        onSave(draft)
      }}
    >
      <Tabs defaultValue="cs">
        <TabsList>
          {LANGS.map((l) => (
            <TabsTrigger key={l.value} value={l.value}>
              {l.label}
            </TabsTrigger>
          ))}
        </TabsList>
        {LANGS.map(({ value: lang }) => (
          <TabsContent key={lang} value={lang} className="space-y-5 pt-3">
            <div className="space-y-1.5">
              <Label htmlFor={`summary-${lang}`}>Shrnutí</Label>
              <Textarea
                id={`summary-${lang}`}
                value={draft[lang].summary}
                maxLength={700}
                required
                onChange={(e) => setSummary(lang, e.target.value)}
              />
            </div>
            <div className="grid gap-5 lg:grid-cols-2">
              {LISTS.map(({ key, title }) => (
                <fieldset key={key} className="min-w-0 space-y-3">
                  <legend className="mb-2 text-base font-semibold">{title}</legend>
                  {draft[lang][key].length === 0 && (
                    <p className="text-muted-foreground">Žádný bod.</p>
                  )}
                  {draft[lang][key].map((item, index) => {
                    const id = `${lang}-${key}-${index}`
                    return (
                      <div
                        key={id}
                        className="space-y-2 rounded-md border border-border p-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-medium text-muted-foreground">
                            Bod {index + 1}
                          </span>
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            onClick={() =>
                              setItems(lang, key, (items) =>
                                items.filter((_, i) => i !== index)
                              )
                            }
                          >
                            <Trash2 className="size-4" />
                            Odebrat
                          </Button>
                        </div>
                        <Label htmlFor={`${id}-title`} className="sr-only">
                          Nadpis
                        </Label>
                        <Input
                          id={`${id}-title`}
                          placeholder="Nadpis"
                          value={item.title}
                          maxLength={120}
                          required
                          onChange={(e) =>
                            setField(lang, key, index, "title", e.target.value)
                          }
                        />
                        <Label htmlFor={`${id}-text`} className="sr-only">
                          Text
                        </Label>
                        <Textarea
                          id={`${id}-text`}
                          placeholder="Text (jedna až dvě věty)"
                          value={item.text}
                          maxLength={400}
                          required
                          onChange={(e) =>
                            setField(lang, key, index, "text", e.target.value)
                          }
                        />
                        <div className="grid gap-2 sm:grid-cols-[1fr_10rem]">
                          <div className="space-y-1">
                            <Label htmlFor={`${id}-source`} className="text-xs">
                              Zdroj (název)
                            </Label>
                            <Input
                              id={`${id}-source`}
                              placeholder="např. CoinDesk"
                              value={item.source_title}
                              maxLength={80}
                              onChange={(e) =>
                                setField(lang, key, index, "source_title", e.target.value)
                              }
                            />
                          </div>
                          <div className="space-y-1">
                            <Label htmlFor={`${id}-date`} className="text-xs">
                              Datum článku
                            </Label>
                            <Input
                              id={`${id}-date`}
                              type="date"
                              value={item.date ?? ""}
                              onChange={(e) =>
                                setField(lang, key, index, "date", e.target.value)
                              }
                            />
                          </div>
                        </div>
                        <div className="space-y-1">
                          <Label htmlFor={`${id}-url`} className="text-xs">
                            Odkaz na článek
                          </Label>
                          <Input
                            id={`${id}-url`}
                            type="url"
                            placeholder="https://…"
                            value={item.source_url}
                            maxLength={500}
                            required
                            onChange={(e) =>
                              setField(lang, key, index, "source_url", e.target.value)
                            }
                          />
                        </div>
                      </div>
                    )
                  })}
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={draft[lang][key].length >= MAX_ITEMS}
                    onClick={() =>
                      setItems(lang, key, (items) => [...items, { ...EMPTY_ITEM }])
                    }
                  >
                    <Plus className="size-4" />
                    Přidat bod
                  </Button>
                </fieldset>
              ))}
            </div>
          </TabsContent>
        ))}
      </Tabs>

      <p className="text-xs text-muted-foreground">
        Upravte obě jazykové verze, anglická se ukazuje anglicky mluvícím
        návštěvníkům. Upravený přehled platí do konce dne, i když index přejde
        do jiného pásma. Nové vygenerování úpravy přepíše.
      </p>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" size="sm" disabled={saving}>
          {saving && <Loader2 className="size-4 animate-spin" />}
          {saving ? "Ukládám…" : "Uložit úpravy"}
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={onCancel} disabled={saving}>
          Zrušit
        </Button>
      </div>
    </form>
  )
}
