import { useEffect, useState, type FC } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import {
  Bot,
  CheckCircle2,
  Cpu,
  FileText,
  FlaskConical,
  Loader2,
  MessagesSquare,
  RefreshCw,
  RotateCcw,
  Save,
  XCircle,
} from "lucide-react"
import {
  getAiChatModels,
  saveAiChatSettings,
  saveAiChatLimits,
} from "@/utils/api/aiChatService.ts"
import { toCzechDateFormat } from "@/utils/functions/dateFunctions.ts"
import type {
  AiChatEffort,
  AiChatModelOption,
  AiChatModelPrice,
  AiChatModelTest,
  AiChatModels,
} from "@/utils/types/aiChat.ts"
import {
  AiChatStatusNotices,
  Notice,
} from "@/components/aiChat/AiChatShared.tsx"
import {
  AI_CHAT_STATUS_KEY,
  useAiChatStatus,
} from "@/utils/hooks/useAiChatStatus.ts"
import { formatNumber } from "@/utils/functions/aiChatFormat.ts"
import { StatCard, StatCardSkeleton } from "@/components/StatCard.tsx"
import { MarketBriefCard } from "@/components/aiChat/MarketBriefCard.tsx"
import { Button } from "@/components/ui/button.tsx"
import { Input } from "@/components/ui/input.tsx"
import { Label } from "@/components/ui/label.tsx"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select.tsx"
import { cn } from "@/lib/utils.ts"

const MODELS_KEY = ["admin", "aiChat", "models"]

const EFFORTS: { value: AiChatEffort; label: string }[] = [
  {
    value: "low",
    label: "Nízký - nejlevnější a nejrychlejší (doporučeno pro chat)",
  },
  { value: "medium", label: "Střední" },
  { value: "high", label: "Vysoký - důkladnější, dražší a pomalejší" },
]

const priceLabel = (price: AiChatModelPrice | null) =>
  price
    ? `$${price.input} / $${price.output} za 1M tokenů (vstup / výstup)`
    : "cena není v ceníku"

const TestResult: FC<{ test: AiChatModelTest }> = ({ test }) =>
  test.ok ? (
    <p className="flex items-center gap-2 text-sm text-emerald-700 dark:text-emerald-400">
      <CheckCircle2 className="size-4 shrink-0" />
      {test.model} funguje - odpověď za{" "}
      {(test.ms / 1000).toLocaleString("cs-CZ", { maximumFractionDigits: 1 })}{" "}
      s.
    </p>
  ) : (
    <p className="flex items-start gap-2 text-sm text-destructive dark:text-red-400">
      <XCircle className="mt-0.5 size-4 shrink-0" />
      <span className="wrap-anywhere">
        {test.model} nefunguje s nastavením chatu: {test.error}
      </span>
    </p>
  )

const LimitsSettings: FC<{ config: NonNullable<ReturnType<typeof useAiChatStatus>["data"]>["config"] }> = ({ config }) => {
  const queryClient = useQueryClient()
  const [values, setValues] = useState({
    rateLimitPerHour: config.rateLimitPerHour,
    rateLimitPerDay: config.rateLimitPerDay,
    maxToolRounds: config.maxToolRounds,
    retentionDays: config.retentionDays,
  })
  useEffect(() => setValues({ rateLimitPerHour: config.rateLimitPerHour, rateLimitPerDay: config.rateLimitPerDay, maxToolRounds: config.maxToolRounds, retentionDays: config.retentionDays }), [config.rateLimitPerHour, config.rateLimitPerDay, config.maxToolRounds, config.retentionDays])
  const original = { rateLimitPerHour: config.rateLimitPerHour, rateLimitPerDay: config.rateLimitPerDay, maxToolRounds: config.maxToolRounds, retentionDays: config.retentionDays }
  const changed = Object.keys(original).some((key) => values[key as keyof typeof values] !== original[key as keyof typeof original])
  const mutation = useMutation({
    mutationFn: saveAiChatLimits,
    onSuccess: () => {
      toast.success("Limity a provoz byly uloženy")
      void queryClient.invalidateQueries({ queryKey: AI_CHAT_STATUS_KEY })
    },
    onError: () => toast.error("Limity se nepodařilo uložit"),
  })
  const fields = [
    { key: "rateLimitPerHour", label: "Zpráv za hodinu / den (na IP i uživatele)", min: 1, max: 10000 },
    { key: "rateLimitPerDay", label: "", min: 1, max: 100000 },
    { key: "maxToolRounds", label: "Max. kol nástrojů na jednu odpověď", min: 1, max: 10 },
    { key: "retentionDays", label: "Uchování konverzací (dní)", min: 1, max: 3650 },
  ] as const
  return (
    <section className="space-y-4 rounded-lg border border-border bg-card p-5">
      <div>
        <h2 className="text-lg font-semibold">Limity a provoz</h2>
        <p className="text-sm text-muted-foreground">Nastavení se ukládá pro chat a má přednost před hodnotami v .env.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {fields.map((field) => (
          <div key={field.key} className="space-y-2">
            <Label htmlFor={`ai-chat-${field.key}`}>{field.label || "Zpráv za den (na IP i uživatele)"}</Label>
            <Input id={`ai-chat-${field.key}`} type="number" min={field.min} max={field.max} step={1} value={values[field.key]} onChange={(event) => setValues((current) => ({ ...current, [field.key]: event.target.value === "" ? 0 : Number(event.target.value) }))} />
            {field.key === "rateLimitPerHour" && <p className="text-xs text-muted-foreground">Aktuálně {config.rateLimitPerHour} za hodinu / {config.rateLimitPerDay} za den.</p>}
          </div>
        ))}
      </div>
      <Button size="sm" onClick={() => mutation.mutate(values)} disabled={!changed || mutation.isPending || Object.values(values).some((value) => !Number.isInteger(value) || value < 1)}>
        {mutation.isPending ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
        Uložit limity
      </Button>
    </section>
  )
}

/** Výběr modelu a effortu s testem před uložením. */
const ModelSettings: FC<{ data: AiChatModels }> = ({ data }) => {
  const queryClient = useQueryClient()
  const [model, setModel] = useState(data.model)
  const [effort, setEffort] = useState<AiChatEffort>(data.effort)
  const [test, setTest] = useState<AiChatModelTest | null>(null)

  useEffect(() => {
    setModel(data.model)
    setEffort(data.effort)
  }, [data.model, data.effort])

  // Aktuální i výchozí model musí být v nabídce, i kdyby ho API už nevracelo.
  const options: AiChatModelOption[] = [...data.available]
  for (const id of [data.model, data.defaultModel]) {
    if (!options.some((option) => option.id === id)) {
      options.unshift({
        id,
        display_name: id,
        created_at: null,
        max_input_tokens: null,
        price: null,
      })
    }
  }
  const selected = options.find((option) => option.id === model)
  const changed = model !== data.model || effort !== data.effort

  const mutation = useMutation({
    mutationFn: (variables: {
      model: string | null
      effort: AiChatEffort | null
      testOnly?: boolean
    }) => saveAiChatSettings(variables),
    onSuccess: (res, variables) => {
      if (res.test) setTest(res.test)
      if (res.saved) {
        toast.success(res.message ?? "Uloženo")
        void queryClient.invalidateQueries({ queryKey: MODELS_KEY })
        void queryClient.invalidateQueries({ queryKey: AI_CHAT_STATUS_KEY })
      } else if (!variables.testOnly) {
        toast.error("Model neprošel testem, nastavení se neuložilo")
      }
    },
    onError: () => toast.error("Nastavení se nepodařilo uložit"),
  })

  return (
    <section className="space-y-4 rounded-lg border border-border bg-card p-5">
      <div>
        <h2 className="text-lg font-semibold">Model</h2>
        <p className="text-sm text-muted-foreground">
          Chat teď používá <span className="font-mono">{data.model}</span>{" "}
          (effort {data.effort})
          {data.overridden ? (
            <>
              , nastavený tady v administraci. Výchozí z <code>.env</code>:{" "}
              <span className="font-mono">{data.defaultModel}</span>.
            </>
          ) : (
            <>
              , výchozí z <code>.env</code> (<code>AI_CHAT_MODEL</code>).
            </>
          )}{" "}
          Před uložením se model otestuje stejným požadavkem, jaký posílá chat.
          Když uložený model později přestane fungovat, chat sám přepne na
          výchozí model.
        </p>
      </div>

      {data.fallback && (
        <Notice tone="error">
          Model <span className="font-mono">{data.fallback.model}</span> přestal{" "}
          {toCzechDateFormat(data.fallback.at)} fungovat a chat odpovídá
          výchozím modelem{" "}
          <span className="font-mono">{data.defaultModel}</span>. Vyberte jiný
          model nebo vraťte výchozí. Chyba: {data.fallback.error}
        </Notice>
      )}
      {data.availableError && (
        <Notice>
          {data.availableError} V nabídce je jen aktuální a výchozí model.
        </Notice>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0 space-y-2">
          <Label htmlFor="ai-chat-model">Model</Label>
          <Select
            value={model}
            onValueChange={(value) => {
              setModel(value)
              setTest(null)
            }}
          >
            <SelectTrigger id="ai-chat-model" className="w-full min-w-0">
              <SelectValue className="block! min-w-0 truncate" />
            </SelectTrigger>
            <SelectContent>
              {options.map((option) => (
                <SelectItem key={option.id} value={option.id}>
                  {option.display_name}
                  {option.id === data.defaultModel ? " (výchozí)" : ""}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <p className="text-xs text-muted-foreground">
            <span className="font-mono">{model}</span> ·{" "}
            {priceLabel(selected?.price ?? null)}
          </p>
        </div>
        <div className="min-w-0 space-y-2">
          <Label htmlFor="ai-chat-effort">Effort</Label>
          <Select
            value={effort}
            onValueChange={(value) => {
              setEffort(value as AiChatEffort)
              setTest(null)
            }}
          >
            <SelectTrigger id="ai-chat-effort" className="w-full min-w-0">
              <SelectValue className="block! min-w-0 truncate" />
            </SelectTrigger>
            <SelectContent>
              {EFFORTS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <p className="text-xs text-muted-foreground">
            Jak důkladně model přemýšlí. Ovlivňuje cenu a rychlost odpovědí.
          </p>
        </div>
      </div>

      {test && <TestResult test={test} />}

      <div className="flex flex-wrap gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => mutation.mutate({ model, effort, testOnly: true })}
          disabled={mutation.isPending}
        >
          {mutation.isPending && mutation.variables?.testOnly ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <FlaskConical className="size-4" />
          )}
          Otestovat
        </Button>
        <Button
          size="sm"
          onClick={() => mutation.mutate({ model, effort })}
          disabled={mutation.isPending || !changed}
        >
          {mutation.isPending && !mutation.variables?.testOnly ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <Save className="size-4" />
          )}
          Otestovat a uložit
        </Button>
        {(data.overridden || data.fallback) && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => mutation.mutate({ model: null, effort: null })}
            disabled={mutation.isPending}
          >
            <RotateCcw className="size-4" />
            Vrátit výchozí z .env
          </Button>
        )}
      </div>
    </section>
  )
}

/** AI asistent → Přehled: stav chatu a nastavení modelu. */
export const AiChatOverview: FC = () => {
  const status = useAiChatStatus()
  const models = useQuery<AiChatModels>({
    queryKey: MODELS_KEY,
    queryFn: getAiChatModels,
    staleTime: 5 * 60_000,
  })
  const data = status.data
  const config = data?.config
  const usage = data?.usage

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">AI asistent</h1>
          <p className="text-sm text-muted-foreground">
            Chat na webu: stav a model, kterým odpovídá
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            void status.refetch()
            void models.refetch()
          }}
          disabled={status.isFetching || models.isFetching}
        >
          <RefreshCw
            className={cn(
              "size-4",
              (status.isFetching || models.isFetching) && "animate-spin"
            )}
          />
          Obnovit
        </Button>
      </header>

      <AiChatStatusNotices data={data} isError={status.isError} />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {status.isPending ? (
          Array.from({ length: 4 }).map((_, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: skeleton
            <StatCardSkeleton key={i} />
          ))
        ) : (
          <>
            <StatCard
              title="Stav"
              value={config?.enabled ? "Zapnutý" : "Vypnutý"}
              footer={
                config?.apiKeyConfigured
                  ? "API klíč nastaven"
                  : "Chybí API klíč"
              }
              icon={Bot}
            />
            <StatCard
              title="Model"
              value={config?.model ?? "—"}
              footer={
                config?.modelOverridden
                  ? "Nastaveno v administraci"
                  : "Výchozí z .env"
              }
              icon={Cpu}
            />
            <StatCard
              title="Dotazy za 30 dní"
              value={formatNumber(usage?.questions30d ?? 0)}
              footer={
                usage
                  ? `24 h: ${formatNumber(usage.questions24h)}, 7 dní: ${formatNumber(usage.questions7d)}`
                  : undefined
              }
              icon={MessagesSquare}
            />
            <StatCard
              title="Index webu"
              value={`${formatNumber(data?.index?.total ?? 0)} stránek`}
              footer={
                data?.index?.lastIndexedAt
                  ? `Naposledy ${toCzechDateFormat(data.index.lastIndexedAt)}`
                  : "Zatím neindexováno"
              }
              icon={FileText}
            />
          </>
        )}
      </div>

      {models.isError && (
        <Notice tone="error">Nastavení modelu se nepodařilo načíst.</Notice>
      )}
      {models.data ? (
        <ModelSettings data={models.data} />
      ) : (
        models.isPending && (
          <div className="h-48 animate-pulse rounded-lg border border-border bg-muted/40" />
        )
      )}

      {config && (
        <LimitsSettings config={config} />
      )}

      <MarketBriefCard />
    </div>
  )
}
