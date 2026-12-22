import { useMemo, useState, type FC } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { Search, ShieldCheck } from "lucide-react"
import { getTradingFeatureAccess, updateTradingFeatureAccess } from "@/utils/api/tradingService.ts"
import type { TradingFeatureAccess } from "@/utils/types/trading.ts"
import { TradingHeader } from "@/components/trading/TradingHeader.tsx"
import { Button } from "@/components/ui/button.tsx"
import { Input } from "@/components/ui/input.tsx"
import { Label } from "@/components/ui/label.tsx"
import { Switch } from "@/components/ui/switch.tsx"

const ACCESS_KEY = ["admin", "trading", "feature-access"]

export const TradingAccess: FC = () => {
  const queryClient = useQueryClient()
  const { data, isPending, isError } = useQuery({ queryKey: ACCESS_KEY, queryFn: getTradingFeatureAccess })
  const [draft, setDraft] = useState<TradingFeatureAccess | null>(null)
  const [search, setSearch] = useState("")
  const current = draft ?? data
  const mutation = useMutation({
    mutationFn: updateTradingFeatureAccess,
    onSuccess: (saved) => {
      queryClient.setQueryData(ACCESS_KEY, saved)
      setDraft(null)
      toast.success("Dostupnost automatického obchodování byla uložena")
    },
    onError: () => toast.error("Nastavení se nepodařilo uložit"),
  })

  const visibleUsers = useMemo(() => {
    const needle = search.trim().toLocaleLowerCase("cs-CZ")
    return (current?.users ?? []).filter((user) =>
      !needle ||
      `${user.firstname ?? ""} ${user.surname ?? ""} ${user.nickname ?? ""} ${user.email ?? ""} ${user.user_id}`
        .toLocaleLowerCase("cs-CZ")
        .includes(needle),
    )
  }, [current?.users, search])

  const update = (change: (value: TradingFeatureAccess) => TradingFeatureAccess) => {
    if (current) setDraft(change(current))
  }

  return (
    <div className="space-y-6">
      <TradingHeader title="Pilotní přístup" description="Rozhodněte, kdo může používat automatické obchodování." />
      {isPending && <p className="text-sm text-muted-foreground">Načítám nastavení…</p>}
      {isError && <p className="text-sm text-destructive">Nastavení dostupnosti se nepodařilo načíst.</p>}
      {current && (
        <>
          <section className="space-y-4 rounded-lg border border-border bg-card p-5">
            <div className="flex items-start gap-3">
              <ShieldCheck className="mt-1 size-5 text-primary" />
              <div>
                <h2 className="text-lg font-semibold">Kdo funkci uvidí</h2>
                <p className="text-sm text-muted-foreground">Komu přístup odeberete, tomu worker zruší otevřené pokyny a jeho strategie přestanou obchodovat. Hlavní vypínač obchodování zůstává samostatný.</p>
              </div>
            </div>
            <div className="grid gap-3 md:grid-cols-3">
              {([
                ["off", "Vypnuto", "Nikdo nemá k funkci přístup."],
                ["selected", "Vybraní uživatelé", "Přístup mají jen uživatelé zaškrtnutí níže."],
                ["all", "Všichni uživatelé", "Funkci mohou používat všichni."],
              ] as const).map(([mode, label, detail]) => (
                <button key={mode} type="button" onClick={() => update((value) => ({ ...value, mode }))}
                  className={`rounded-lg border p-4 text-left ${current.mode === mode ? "border-primary bg-primary/5" : "border-border hover:bg-muted/50"}`}>
                  <span className="font-medium">{label}</span>
                  <span className="mt-1 block text-sm text-muted-foreground">{detail}</span>
                </button>
              ))}
            </div>
          </section>

          {current.mode === "selected" && (
            <section className="space-y-4 rounded-lg border border-border bg-card p-5">
              <div>
                <h2 className="text-lg font-semibold">Povolení uživatelé</h2>
                <p className="text-sm text-muted-foreground">Přístup se ukládá pro každého uživatele samostatně.</p>
              </div>
              <div className="relative max-w-sm">
                <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input className="pl-9" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Hledat podle jména, přezdívky, e-mailu nebo ID" aria-label="Hledat uživatele" />
              </div>
              <div className="divide-y divide-border rounded-md border border-border">
                {visibleUsers.map((user) => (
                  <Label key={user.user_id} className="flex cursor-pointer items-center justify-between gap-4 px-4 py-3">
                    <span className="min-w-0">
                      <span className="block truncate font-medium">
                        {[user.firstname, user.surname].filter(Boolean).join(" ") || user.nickname || `Uživatel ${user.user_id}`}
                      </span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {[user.nickname, user.email, `ID ${user.user_id}`].filter(Boolean).join(" · ")}
                      </span>
                    </span>
                    <Switch checked={user.enabled} onCheckedChange={(enabled) => update((value) => ({ ...value, users: value.users.map((item) => item.user_id === user.user_id ? { ...item, enabled } : item) }))} aria-label={`Povolit funkci uživateli ${user.nickname ?? user.user_id}`} />
                  </Label>
                ))}
                {visibleUsers.length === 0 && <p className="p-4 text-sm text-muted-foreground">Žádní uživatelé neodpovídají hledání.</p>}
              </div>
            </section>
          )}

          <div className="flex justify-end">
            <Button disabled={!draft || mutation.isPending} onClick={() => draft && mutation.mutate(draft)}>
              {mutation.isPending ? "Ukládám…" : "Uložit nastavení"}
            </Button>
          </div>
        </>
      )}
    </div>
  )
}
