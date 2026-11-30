import { aiChatConfig } from "../../env.ts";
import type { AiChatPageContext } from "../../utils/types/aiChat.ts";

/** Prvky, které do kontextu stránky nepatří (navigace, patička, samotný widget, cookie lišta…). */
const EXCLUDED = "nav, header, footer, script, style, noscript, svg, [aria-hidden='true'], [data-ai-chat-ignore]";

/**
 * Text hlavního obsahu aktuální stránky pro AI asistenta: element podle
 * `aiChatConfig.contentSelector` (výchozí `main`), bez navigace a patičky,
 * zkrácený na `aiChatConfig.maxPageText` znaků. Hodnoty formulářů se neberou,
 * jen viditelný text stránky.
 */
export const collectPageContext = (): AiChatPageContext => {
  const root =
    document.querySelector<HTMLElement>(aiChatConfig.contentSelector) ??
    document.querySelector<HTMLElement>("#root") ??
    document.body;

  const clone = root.cloneNode(true) as HTMLElement;
  for (const element of clone.querySelectorAll(EXCLUDED)) {
    element.remove();
  }
  // Klon nemá layout (innerText by nefungoval), takže blokovým prvkům přidáme zalomení ručně,
  // jinak by textContent slepil sousední odstavce a buňky tabulek do jednoho slova.
  for (const element of clone.querySelectorAll("p, div, li, h1, h2, h3, h4, h5, h6, tr, td, th, section, article, br, dt, dd")) {
    element.append("\n");
  }
  const text = (clone.textContent ?? "")
    .replace(/[ \t ]+/g, " ")
    .replace(/\s*\n\s*/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, aiChatConfig.maxPageText);

  return {
    url: window.location.href,
    title: document.title,
    text,
  };
};
