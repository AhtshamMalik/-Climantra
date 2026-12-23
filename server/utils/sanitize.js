const DANGEROUS_TAGS = [
  'script',
  'style',
  'object',
  'embed',
  'applet',
  'meta',
  'link',
  'base',
  'form',
  'input',
  'button',
  'textarea',
  'select',
];

const ALLOWED_IFRAME_HOSTS = new Set([
  'www.youtube.com',
  'youtube.com',
  'youtu.be',
  'player.vimeo.com',
  'maps.google.com',
  'www.google.com',
]);

/**
 * Pure-ESM server-side HTML sanitizer (zero CommonJS/htmlparser2 ESM conflicts on Vercel Serverless).
 * Paired with DOMPurify on the React client for defense-in-depth.
 */
export function sanitizeRichText(dirtyHtml = '') {
  if (!dirtyHtml) return '';
  let html = String(dirtyHtml);

  // Strip HTML comments
  html = html.replace(/<!--[\s\S]*?-->/g, '');

  // Strip dangerous tag blocks and standalone dangerous tags
  for (const tag of DANGEROUS_TAGS) {
    html = html.replace(new RegExp(`<${tag}\\b[^>]*>[\\s\\S]*?<\\/${tag}>`, 'gi'), '');
    html = html.replace(new RegExp(`<\\/?${tag}\\b[^>]*>`, 'gi'), '');
  }

  // Restrict <iframe> strictly to trusted video/map hosts
  html = html.replace(/<iframe\b([^>]*)>([\s\S]*?)<\/iframe>/gi, (full, attrs) => {
    const srcMatch = attrs.match(/\bsrc\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
    const src = srcMatch ? (srcMatch[1] || srcMatch[2] || srcMatch[3] || '').trim() : '';
    try {
      const u = new URL(src);
      if ((u.protocol === 'https:' || u.protocol === 'http:') && ALLOWED_IFRAME_HOSTS.has(u.hostname.toLowerCase())) {
        return full;
      }
    } catch {}
    return '';
  });

  // Strip inline event handlers (onclick=, onerror=, onload=, etc.)
  html = html.replace(/\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');

  // Strip javascript:, vbscript:, data:text/html schemes in href/src/action/xlink:href
  html = html.replace(
    /\b(href|src|action|xlink:href)\s*=\s*(["']?)\s*(?:javascript|vbscript|data:text\/html):[^"'\s>]*\2/gi,
    '$1="#"'
  );

  // Ensure target="_blank" links include rel="noopener noreferrer"
  html = html.replace(/<a\b([^>]*target\s*=\s*["']?_blank["']?[^>]*)>/gi, (m, attrs) => {
    if (/\brel\s*=/i.test(attrs)) return m;
    return `<a${attrs} rel="noopener noreferrer">`;
  });

  return html.trim();
}

export function sanitizeSvg(svgContent = '') {
  return String(svgContent)
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi, '')
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/javascript:/gi, '')
    .replace(/data:text\/html/gi, '');
}

export function slugify(text = '') {
  return (
    String(text)
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || `item-${Date.now()}`
  );
}
