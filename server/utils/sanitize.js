import sanitizeHtml from 'sanitize-html';

export function sanitizeRichText(dirtyHtml = '') {
  if (!dirtyHtml) return '';
  return sanitizeHtml(String(dirtyHtml), {
    allowedTags: sanitizeHtml.defaults.allowedTags.concat([
      'img',
      'h1',
      'h2',
      'h3',
      'h4',
      'h5',
      'h6',
      'figure',
      'figcaption',
      'span',
      'div',
      'section',
      'iframe',
      'u',
      's',
      'hr',
      'table',
      'thead',
      'tbody',
      'tr',
      'th',
      'td',
    ]),
    allowedAttributes: {
      '*': ['class', 'style'],
      a: ['href', 'name', 'target', 'rel', 'title'],
      img: ['src', 'alt', 'title', 'width', 'height', 'loading'],
      iframe: [
        'src',
        'width',
        'height',
        'title',
        'frameborder',
        'allow',
        'allowfullscreen',
        'loading',
        'referrerpolicy',
      ],
    },
    allowedIframeHostnames: [
      'www.youtube.com',
      'youtube.com',
      'youtu.be',
      'player.vimeo.com',
      'maps.google.com',
      'www.google.com',
    ],
    allowedSchemes: ['http', 'https', 'mailto', 'tel'],
    allowProtocolRelative: false,
    allowedStyles: {
      '*': {
        color: [/^#[0-9a-fA-F]{3,8}$/, /^rgb\(/, /^rgba\(/],
        'background-color': [/^#[0-9a-fA-F]{3,8}$/, /^rgb\(/, /^rgba\(/],
        'text-align': [/^(left|right|center|justify)$/],
        'font-weight': [/^(normal|bold|[1-9]00)$/],
        'font-style': [/^(normal|italic)$/],
        'padding': [/^[0-9a-zA-Z\s.%-]+$/],
        'margin': [/^[0-9a-zA-Z\s.%-]+$/],
        'border-radius': [/^[0-9a-zA-Z\s.%-]+$/],
      },
    },
    transformTags: {
      a: (tagName, attribs) => {
        if (attribs.target === '_blank') {
          attribs.rel = 'noopener noreferrer';
        }
        return { tagName, attribs };
      },
    },
  });
}

/**
 * Basic SVG sanitizer to strip <script>, foreignObject, and inline event handlers.
 */
export function sanitizeSvg(svgContent = '') {
  return String(svgContent)
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi, '')
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/javascript:/gi, '')
    .replace(/data:text\/html/gi, '');
}

export function slugify(text = '') {
  return String(text)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || `item-${Date.now()}`;
}
