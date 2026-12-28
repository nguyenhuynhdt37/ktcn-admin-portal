import sanitizeHtml from "sanitize-html";

function hasUnsafeControlChars(value: string): boolean {
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code <= 31 || code === 127) return true;
  }
  return false;
}

function extractNormalizedScheme(value: string): string | undefined {
  return Array.from(value)
    .filter((char) => char.charCodeAt(0) > 32 && char.charCodeAt(0) !== 127)
    .join("")
    .match(/^([a-z][a-z0-9+.-]*):/i)?.[1]
    ?.toLowerCase();
}

const SAFE_COLOR_RE = /^(#[0-9a-f]{3,8}|rgba?\([\d\s.,%/]+\)|hsla?\([\d\s.,%/a-z]+\)|var\(--[a-z0-9-]+\)|[a-z]+|transparent|inherit|currentColor)$/i;
const SAFE_BACKGROUND_RE = /^(#[0-9a-f]{3,8}|rgba?\([\d\s.,%/]+\)|hsla?\([\d\s.,%/a-z]+\)|var\(--[a-z0-9-]+\)|linear-gradient\([a-z0-9\s#.,()%+-]+\)|[a-z]+|transparent|none)$/i;
const SAFE_DIMENSION_RE = /^(auto|none|fit-content|max-content|min-content|0|\d+(\.\d+)?(px|pt|em|rem|%|vh|vw|fr)|calc\([\d\s.%+\-*/pxrem]+\))$/i;
const SAFE_SPACING_RE = /^((auto|0|-?\d+(\.\d+)?(px|pt|em|rem|%))(\s+(auto|0|-?\d+(\.\d+)?(px|pt|em|rem|%))){0,3})$/i;
const SAFE_BORDER_RE = /^(none|0|\d+(\.\d+)?px\s+(solid|dashed|dotted|double)\s+(#[0-9a-f]{3,8}|rgba?\([\d\s.,%/]+\)|var\(--[a-z0-9-]+\)|[a-z]+|transparent|currentColor))$/i;
const SAFE_GRID_RE = /^(repeat\((auto-fit|auto-fill|\d+),\s*(minmax\([\d\w.%+\-\s,]+\)|[\d.]+fr|auto)\)|((minmax\([\d\w.%+\-\s,]+\)|[\d.]+(fr|px|%)|auto)\s*){1,12})$/i;
const SAFE_SHADOW_RE = /^(none|[\d.\-\s]+(px|rem|em)(\s+[\d.\-\s]+(px|rem|em)){1,3}\s+(#[0-9a-f]{3,8}|rgba?\([\d\s.,%/]+\)))$/i;

const SHARED_RICH_HTML_OPTIONS: sanitizeHtml.IOptions = {
  allowedTags: [
    ...sanitizeHtml.defaults.allowedTags,
    "header",
    "footer",
    "nav",
    "section",
    "article",
    "aside",
    "main",
    "figure",
    "figcaption",
    "details",
    "summary",
    "address",
    "time",
    "mark",
    "small",
    "cite",
    "picture",
    "img",
    "iframe",
    "video",
    "audio",
    "source",
  ],
  allowedAttributes: {
    "*": [
      "id",
      "class",
      "title",
      "style",
      "dir",
      "lang",
      "role",
      "aria-label",
      "aria-hidden",
      "data-block-type",
    ],
    a: ["href", "name", "target", "rel"],
    img: ["src", "alt", "width", "height", "loading"],
    iframe: ["src", "width", "height", "allowfullscreen", "title", "loading"],
    video: ["src", "controls", "poster", "width", "height"],
    audio: ["src", "controls"],
    source: ["src", "type"],
    td: ["colspan", "rowspan"],
    th: ["colspan", "rowspan", "scope"],
    col: ["span", "width"],
    time: ["datetime"],
    details: ["open"],
  },
  allowedSchemes: ["https", "http", "mailto", "tel"],
  allowProtocolRelative: false,
  allowedIframeHostnames: [
    "www.youtube.com",
    "www.youtube-nocookie.com",
    "player.vimeo.com",
    "www.google.com",
  ],
  transformTags: {
    a: (tagName, attribs) => {
      if (attribs.target === "_blank") {
        const tokens = new Set(
          (attribs.rel ?? "")
            .split(/\s+/)
            .map((token) => token.trim().toLowerCase())
            .filter(Boolean)
        );
        tokens.add("noopener");
        tokens.add("noreferrer");
        return {
          tagName,
          attribs: { ...attribs, rel: Array.from(tokens).join(" ") },
        };
      }
      return { tagName, attribs };
    },
    iframe: (tagName, attribs) => {
      const src = (attribs.src ?? "").trim();
      try {
        const parsed = new URL(src);
        if (parsed.hostname === "www.google.com" && !parsed.pathname.startsWith("/maps/embed")) {
          const rest = { ...attribs };
          delete rest.src;
          return { tagName, attribs: rest };
        }
      } catch {
        // sanitize-html strips invalid iframe URLs automatically
      }
      return { tagName, attribs };
    },
  },
  exclusiveFilter: (frame) => frame.tag === "iframe" && !frame.attribs.src,
  allowedStyles: {
    "*": {
      display: [/^(block|inline|inline-block|flex|inline-flex|grid|inline-grid|table|list-item|none)$/i],
      flex: [/^(\d+(\s+\d+)?(\s+(auto|0|\d+(\.\d+)?(px|%|rem|em)))?|none|auto)$/i],
      "flex-direction": [/^(row|row-reverse|column|column-reverse)$/i],
      "flex-wrap": [/^(nowrap|wrap|wrap-reverse)$/i],
      "grid-template-columns": [SAFE_GRID_RE],
      gap: [SAFE_SPACING_RE],
      "row-gap": [SAFE_SPACING_RE],
      "column-gap": [SAFE_SPACING_RE],
      "justify-content": [/^(flex-start|flex-end|center|space-between|space-around|space-evenly|start|end)$/i],
      "align-items": [/^(stretch|flex-start|flex-end|center|baseline|start|end)$/i],
      "align-self": [/^(auto|stretch|flex-start|flex-end|center|baseline)$/i],
      "text-align": [/^(left|right|center|justify)$/i],
      "vertical-align": [/^(baseline|top|middle|bottom|text-top|text-bottom)$/i],
      color: [SAFE_COLOR_RE],
      background: [SAFE_BACKGROUND_RE],
      "background-color": [SAFE_COLOR_RE],
      "font-size": [/^\d+(\.\d+)?(px|pt|em|rem|%)$/],
      "font-weight": [/^(normal|bold|bolder|lighter|[1-9]00)$/i],
      "font-style": [/^(normal|italic)$/i],
      "line-height": [/^(normal|\d+(\.\d+)?(px|em|rem|%)?)$/i],
      "letter-spacing": [/^(normal|-?\d+(\.\d+)?(px|em|rem))$/i],
      "text-decoration": [/^(none|underline|line-through)$/i],
      "text-transform": [/^(none|uppercase|lowercase|capitalize)$/i],
      "white-space": [/^(normal|nowrap|pre|pre-wrap|pre-line)$/i],
      width: [SAFE_DIMENSION_RE],
      "min-width": [SAFE_DIMENSION_RE],
      "max-width": [SAFE_DIMENSION_RE],
      height: [SAFE_DIMENSION_RE],
      "min-height": [SAFE_DIMENSION_RE],
      "max-height": [SAFE_DIMENSION_RE],
      margin: [SAFE_SPACING_RE],
      "margin-top": [SAFE_SPACING_RE],
      "margin-right": [SAFE_SPACING_RE],
      "margin-bottom": [SAFE_SPACING_RE],
      "margin-left": [SAFE_SPACING_RE],
      padding: [SAFE_SPACING_RE],
      "padding-top": [SAFE_SPACING_RE],
      "padding-right": [SAFE_SPACING_RE],
      "padding-bottom": [SAFE_SPACING_RE],
      "padding-left": [SAFE_SPACING_RE],
      border: [SAFE_BORDER_RE],
      "border-top": [SAFE_BORDER_RE],
      "border-right": [SAFE_BORDER_RE],
      "border-bottom": [SAFE_BORDER_RE],
      "border-left": [SAFE_BORDER_RE],
      "border-radius": [SAFE_SPACING_RE],
      "border-color": [SAFE_COLOR_RE],
      "box-shadow": [SAFE_SHADOW_RE],
      opacity: [/^(0(\.\d+)?|1(\.0+)?)$/],
      "object-fit": [/^(contain|cover|fill|none|scale-down)$/i],
      "list-style": [/^(none|disc|circle|square|decimal)$/i],
      "list-style-type": [/^(none|disc|circle|square|decimal)$/i],
      overflow: [/^(visible|hidden|auto|scroll)$/i],
      "overflow-x": [/^(visible|hidden|auto|scroll)$/i],
      float: [/^(left|right|none)$/i],
      clear: [/^(left|right|both|none)$/i],
      "box-sizing": [/^(border-box|content-box)$/i],
    },
  },
  nestingLimit: 100,
};

/** Sanitize at every raw HTML rendering boundary, including AI and CMS previews. */
export function sanitizeRichHtml(value: string | null | undefined): string {
  return sanitizeHtml(value ?? "", SHARED_RICH_HTML_OPTIONS);
}

/** Sanitize WordPress-style dynamic Header / Footer HTML before rendering. */
export function sanitizeLayoutHtml(value: string | null | undefined): string {
  return sanitizeHtml(value ?? "", SHARED_RICH_HTML_OPTIONS);
}

/**
 * Sanitize link hrefs before binding to `<a href>`.
 * Allows safe relative paths (`/foo`, `#hash`, `?query`) and `http/https/mailto/tel`.
 * Blocks `javascript:`, `data:`, control-character bypasses, and protocol-relative `//` URLs.
 */
export function sanitizeHref(value?: string | null, fallback = "#"): string {
  const href = (value ?? "").trim();
  if (!href || hasUnsafeControlChars(href)) return fallback;
  if (href.startsWith("//") || href.startsWith("/\\") || href.startsWith("\\")) {
    return fallback;
  }
  const scheme = extractNormalizedScheme(href);
  if (!scheme) {
    if (href.startsWith("/") || href.startsWith("#") || href.startsWith("?")) {
      return href;
    }
    return isValidWebsiteUrl(href) ? `https://${href}` : fallback;
  }
  return /^(https?|mailto|tel)$/.test(scheme) ? href : fallback;
}

/**
 * Sanitize external website URLs (e.g. `website`, `link_url`) for safe external navigation.
 * Returns `null` if unsafe or empty.
 */
export function toSafeExternalHref(value?: string | null): string | null {
  const href = (value ?? "").trim();
  if (!href || hasUnsafeControlChars(href)) return null;
  if (href.startsWith("//") || href.startsWith("/\\") || href.startsWith("\\")) {
    return null;
  }
  const scheme = extractNormalizedScheme(href);
  if (!scheme) {
    if (href.startsWith("/")) return href;
    return isValidWebsiteUrl(href) ? `https://${href}` : null;
  }
  if (scheme !== "http" && scheme !== "https") return null;
  try {
    const parsed = new URL(href);
    return parsed.protocol === "http:" || parsed.protocol === "https:" ? href : null;
  } catch {
    return null;
  }
}

/**
 * Validate internal navigation targets (login redirects, notification `related_url`)
 * to prevent open redirects via `//evil.com` or external URLs.
 */
export function toSafeInternalPath(value?: string | null, fallback = "/"): string {
  const path = (value ?? "").trim();
  if (!path || hasUnsafeControlChars(path)) return fallback;
  if (!path.startsWith("/") || path.startsWith("//") || path.startsWith("/\\")) {
    return fallback;
  }
  return path;
}

const HOST_LABEL_RE = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i;

/**
 * ReDoS-safe website URL validator supporting optional `http(s)://`, subdomains, ports, and query strings.
 */
export function isValidWebsiteUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 255) return false;
  if (hasUnsafeControlChars(trimmed) || /\s/.test(trimmed)) return false;
  if (trimmed.startsWith("//") || trimmed.startsWith("/")) return false;

  const scheme = extractNormalizedScheme(trimmed);
  if (scheme && scheme !== "http" && scheme !== "https") return false;

  const candidate = scheme ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return false;
    const labels = parsed.hostname.split(".");
    if (labels.length < 2) return false;
    const tld = labels[labels.length - 1];
    if (!tld || !(/^[a-z]{2,24}$/i.test(tld) || /^xn--[a-z0-9]{2,}$/i.test(tld))) {
      return false;
    }
    return labels.every((label) => HOST_LABEL_RE.test(label));
  } catch {
    return false;
  }
}

/**
 * Largest request body the API accepts (MAX_CONTENT_LENGTH in the backend). It covers the whole
 * multipart body, so a little room is kept for the form fields around the file.
 */
const MAX_UPLOAD_MB = 10;
const MAX_UPLOAD_BYTES = MAX_UPLOAD_MB * 1024 * 1024 - 4096;

/**
 * Client-side image file guard: checks MIME type, rejects SVG unless explicitly allowed, and caps size.
 */
export function validateImageFile(
  file: Pick<File, "type" | "size" | "name">,
  options: { maxSizeMb?: number; allowSvg?: boolean } = {}
): string | null {
  const maxSizeMb = options.maxSizeMb ?? 5;
  const allowSvg = options.allowSvg ?? false;
  const normalizedType = (file.type || "").toLowerCase();
  const normalizedName = (file.name || "").toLowerCase();

  if (!normalizedType.startsWith("image/")) {
    return "Vui lòng chọn tệp hình ảnh hợp lệ.";
  }
  if (!allowSvg && (normalizedType === "image/svg+xml" || normalizedName.endsWith(".svg"))) {
    return "Không hỗ trợ tải tệp SVG tại mục này.";
  }
  if (file.size > Math.min(maxSizeMb * 1024 * 1024, MAX_UPLOAD_BYTES)) {
    return `Dung lượng ảnh không được vượt quá ${maxSizeMb}MB.`;
  }
  return null;
}

/** Guard for documents and media inserted from the editor. */
export function validateAttachmentFile(file: Pick<File, "size">): string | null {
  return file.size > MAX_UPLOAD_BYTES
    ? `Dung lượng tập tin phải nhỏ hơn ${MAX_UPLOAD_MB}MB.`
    : null;
}

/** Shortest password the API accepts when one is set (MIN_PASSWORD_LENGTH in the backend). */
export const MIN_PASSWORD_LENGTH = 10;
