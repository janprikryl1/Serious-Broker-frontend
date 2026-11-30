import { webOrigin } from "@/env.ts"
import type {
  AiChatCrawledPage,
  AiChatCrawlProgress,
} from "@/utils/types/aiChat.ts"

/** Kanonický web, pod jehož URL se stránky ukládají (i když se prochází localhost). */
const CANONICAL_SITE = "https://serious.broker"
const RENDER_TIMEOUT_MS = 20_000
const POLL_MS = 300
/** Text se musí tolikrát po sobě nezměnit, aby se stránka považovala za vykreslenou. */
const STABLE_POLLS = 4
const EXCLUDED =
  "nav, header, footer, script, style, noscript, svg, [aria-hidden='true'], [data-ai-chat-ignore]"

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

const normalizePath = (path: string) => path.replace(/\/+$/, "") || "/"

/**
 * Projde veřejné stránky webu pro index AI asistenta.
 *
 * Web je React SPA, takže text existuje až po vykreslení. Admin běží na stejné
 * doméně jako web (subpath /admin/), proto může stránku otevřít ve skrytém
 * iframu a přečíst její DOM - žádný headless prohlížeč ani klíč na serveru.
 * Bere se text `<main>` bez navigace, patičky a widgetu. Stránka, která
 * přesměruje jinam (neexistující nebo chráněná routa), se přeskočí.
 */
export const crawlPublicPages = async (
  paths: string[],
  onProgress: (progress: AiChatCrawlProgress[]) => void
): Promise<AiChatCrawledPage[]> => {
  const progress: AiChatCrawlProgress[] = paths.map((path) => ({
    path,
    state: "pending",
  }))
  const report = (index: number, update: Partial<AiChatCrawlProgress>) => {
    progress[index] = { ...progress[index], ...update }
    onProgress([...progress])
  }
  report(0, {})

  const pages: AiChatCrawledPage[] = []
  for (const [index, path] of paths.entries()) {
    report(index, { state: "running" })
    const iframe = document.createElement("iframe")
    // Mimo obrazovku, ale vykreslený: innerText potřebuje layout (display:none
    // ani visibility:hidden nejdou, vrátily by prázdný text).
    Object.assign(iframe.style, {
      position: "fixed",
      left: "-20000px",
      top: "0",
      width: "1280px",
      height: "900px",
      opacity: "0",
      pointerEvents: "none",
      border: "0",
    })
    iframe.setAttribute("aria-hidden", "true")
    iframe.tabIndex = -1
    iframe.title = "Index AI asistenta"
    iframe.src = `${webOrigin}${path}`
    document.body.appendChild(iframe)

    try {
      const result = await readRenderedPage(iframe, path)
      if ("skip" in result) {
        report(index, { state: "skipped", detail: result.skip })
      } else {
        pages.push({
          url: `${CANONICAL_SITE}${path}`,
          title: result.title,
          content: result.text,
          language: "cs",
        })
        report(index, {
          state: "ok",
          detail: `${result.text.length.toLocaleString("cs-CZ")} znaků`,
        })
      }
    } finally {
      iframe.remove()
    }
  }
  return pages
}

const readRenderedPage = async (
  iframe: HTMLIFrameElement,
  path: string
): Promise<{ title: string; text: string } | { skip: string }> => {
  const started = Date.now()
  let lastText = ""
  let stable = 0

  while (Date.now() - started < RENDER_TIMEOUT_MS) {
    await sleep(POLL_MS)
    let doc: Document | null = null
    try {
      doc = iframe.contentDocument
    } catch {
      return { skip: "stránku nelze číst (jiná doména)" }
    }
    if (!doc || doc.readyState === "loading") continue

    // Dokud se stránka nenačte, je v iframu about:blank (pathname "blank").
    const rawPath = iframe.contentWindow?.location.pathname ?? "blank"
    if (rawPath !== "blank") {
      const currentPath = normalizePath(rawPath)
      if (currentPath !== normalizePath(path)) {
        return { skip: `přesměrováno na ${currentPath}` }
      }
    }

    const root = doc.querySelector<HTMLElement>("main")
    if (!root) continue
    const text = extractText(root)
    if (text.length >= 40 && text === lastText) {
      stable++
      if (stable >= STABLE_POLLS) return { title: doc.title, text }
    } else {
      stable = 0
      lastText = text
    }
  }
  return lastText.length >= 40
    ? { title: iframe.contentDocument?.title ?? "", text: lastText }
    : { skip: "stránka nemá žádný text" }
}

const extractText = (root: HTMLElement): string => {
  // Iframe je jednorázový, takže vyloučené prvky stačí schovat přímo v něm.
  for (const element of root.querySelectorAll<HTMLElement>(EXCLUDED)) {
    element.style.display = "none"
  }
  return root.innerText
    .replace(/[ \t ]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
}
