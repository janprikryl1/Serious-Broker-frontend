// biome-ignore-all lint/suspicious/noArrayIndexKey: rendered text blocks are never reordered, the position is their identity
import { type FC, type MouseEvent, type ReactNode, Fragment } from "react";
import { useNavigate } from "react-router-dom";
import { PROTECTED_ROUTES, routes } from "../../utils/constants";
import { useUserContext } from "../../utils/providers/providerUser.tsx";

/**
 * Bezpečné vykreslení odpovědi AI (podmnožina Markdownu: odstavce, odrážky,
 * číslované seznamy, **tučně**, *kurzíva*, `kód`, [odkaz](url) a holé URL).
 *
 * Text se nikdy nevkládá jako HTML (žádné dangerouslySetInnerHTML) - skládají
 * se z něj React elementy, takže <script> ani atributy z odpovědi nemají jak
 * se dostat do DOM. Odkazy projdou whitelistem schémat (http, https, mailto,
 * relativní cesta), takže ani `javascript:` URL neprojde.
 */

const SITE_HOSTS = ["serious.broker", "www.serious.broker"];
/** Cesty jiných buildů (admin/editor/interní nástroje) potřebují plnou navigaci, ne router webu. */
const OTHER_APPS = ["/admin", "/editor", "/internal"];

const safeHref = (raw: string): string | null => {
  const href = raw.trim();
  if (href.startsWith("/") && !href.startsWith("//")) return href;
  try {
    const url = new URL(href);
    return ["http:", "https:", "mailto:"].includes(url.protocol) ? url.toString() : null;
  } catch {
    return null;
  }
};

/** Cesta v rámci webu, pokud odkaz vede na naši doménu (nebo aktuální origin), jinak null. */
const internalPath = (href: string): string | null => {
  try {
    const url = new URL(href, window.location.origin);
    const own = url.host === window.location.host || SITE_HOSTS.includes(url.host);
    if (!own || !["http:", "https:"].includes(url.protocol)) return null;
    if (OTHER_APPS.some((prefix) => url.pathname === prefix || url.pathname.startsWith(`${prefix}/`))) return null;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return null;
  }
};

/**
 * Stránka jen pro přihlášené (stejná pravidla jako přesměrování v ProviderUser).
 * Nepřihlášeného by poslala na úvod, takže odkaz vede přes přihlášení a po něm
 * zpátky na cílovou stránku (`?redirect=`, ověřuje getSafeRedirect).
 */
const viaSignInIfProtected = (path: string, signedIn: boolean): string => {
  if (signedIn) return path;
  const pathname = path.split(/[?#]/)[0];
  const isProtected = PROTECTED_ROUTES.some((route) => pathname === route || pathname.startsWith(`${route}/`));
  return isProtected ? `${routes.signIn}?redirect=${encodeURIComponent(path)}` : path;
};

const Link: FC<{ href: string; children: ReactNode; onNavigate?: () => void }> = ({ href, children, onNavigate }) => {
  const navigate = useNavigate();
  const { user } = useUserContext();
  const internal = internalPath(href);
  const path = internal === null ? null : viaSignInIfProtected(internal, user !== undefined);
  const onClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (!path || event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
    event.preventDefault();
    navigate(path);
    onNavigate?.();
  };
  return path ? (
    <a href={path} onClick={onClick}>
      {children}
    </a>
  ) : (
    <a href={href} target="_blank" rel="noopener noreferrer nofollow">
      {children}
    </a>
  );
};

const INLINE = /(`[^`\n]+`)|(\*\*[^*\n]+\*\*)|(\[[^\]\n]+\]\([^)\s]+\))|(https?:\/\/[^\s<>()]+[^\s<>().,;:!?"'])|(\*[^*\n]+\*)|(_[^_\n]+_)/g;

const renderInline = (text: string, keyPrefix: string, onNavigate?: () => void): ReactNode[] => {
  const nodes: ReactNode[] = [];
  let last = 0;
  let index = 0;
  for (const match of text.matchAll(INLINE)) {
    const start = match.index ?? 0;
    if (start > last) nodes.push(text.slice(last, start));
    const token = match[0];
    const key = `${keyPrefix}-${index++}`;
    if (match[1]) {
      nodes.push(<code key={key}>{token.slice(1, -1)}</code>);
    } else if (match[2]) {
      nodes.push(<strong key={key}>{renderInline(token.slice(2, -2), key, onNavigate)}</strong>);
    } else if (match[3]) {
      const separator = token.indexOf("](");
      const label = token.slice(1, separator);
      const href = safeHref(token.slice(separator + 2, -1));
      nodes.push(
        href ? (
          <Link key={key} href={href} onNavigate={onNavigate}>
            {label}
          </Link>
        ) : (
          <Fragment key={key}>{label}</Fragment>
        ),
      );
    } else if (match[4]) {
      const href = safeHref(token);
      nodes.push(
        href ? (
          <Link key={key} href={href} onNavigate={onNavigate}>
            {token}
          </Link>
        ) : (
          token
        ),
      );
    } else {
      nodes.push(<em key={key}>{token.slice(1, -1)}</em>);
    }
    last = start + token.length;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return nodes;
};

const withLineBreaks = (lines: string[], keyPrefix: string, onNavigate?: () => void): ReactNode[] =>
  lines.flatMap((line, i) => {
    const content = renderInline(line, `${keyPrefix}-${i}`, onNavigate);
    return i === 0 ? content : [<br key={`${keyPrefix}-br-${i}`} />, ...content];
  });

export const AiChatMarkdown: FC<{ text: string; onNavigate?: () => void }> = ({ text, onNavigate }) => {
  const blocks = text.replace(/\r\n/g, "\n").split(/\n{2,}/);
  return (
    <>
      {blocks.map((block, blockIndex) => {
        const lines = block.split("\n").filter((line) => line.trim() !== "");
        if (lines.length === 0) return null;
        const key = `b${blockIndex}`;
        const bullet = /^\s*[-*•]\s+/;
        const numbered = /^\s*\d+[.)]\s+/;
        if (lines.every((line) => bullet.test(line))) {
          return (
            <ul key={key}>
              {lines.map((line, i) => (
                <li key={`${key}-${i}`}>{renderInline(line.replace(bullet, ""), `${key}-${i}`, onNavigate)}</li>
              ))}
            </ul>
          );
        }
        if (lines.every((line) => numbered.test(line))) {
          return (
            <ol key={key}>
              {lines.map((line, i) => (
                <li key={`${key}-${i}`}>{renderInline(line.replace(numbered, ""), `${key}-${i}`, onNavigate)}</li>
              ))}
            </ol>
          );
        }
        // Nadpisy (#) model používat nemá; kdyby přesto přišly, zobrazí se jako tučný text.
        const plain = lines.map((line) => line.replace(/^#{1,6}\s+(.*)$/, "**$1**"));
        return <p key={key}>{withLineBreaks(plain, key, onNavigate)}</p>;
      })}
    </>
  );
};
