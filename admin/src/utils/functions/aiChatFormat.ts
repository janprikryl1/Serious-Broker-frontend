export const formatNumber = (value: number) => value.toLocaleString("cs-CZ")

/** Odhad v USD; malé částky s víc desetinnými místy, ať 0,0004 $ není „0,00 $“. */
export const formatUsd = (value: number | null | undefined) => {
  if (value === null || value === undefined) return "—"
  const digits = value !== 0 && Math.abs(value) < 0.1 ? 4 : 2
  return `${value.toLocaleString("cs-CZ", { minimumFractionDigits: digits, maximumFractionDigits: digits })} $`
}
