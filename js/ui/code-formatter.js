// ============================================================================
// Multi-Line Code Snippet Formatter & Safe Syntax Highlighter
// ============================================================================
// - Normalizes literal `\n` / `\t` sequences (e.g., from PostgreSQL strings)
// - Expands cramped single-line CSS blocks into indented multi-line blocks
// - Renders crisp, high-contrast numbered lines with safe HTML escaping
// ============================================================================

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/**
 * Normalizes escaped newlines and expands compact single-line CSS rules
 * into clean, readable multi-line code.
 */
export function normalizeCodeSnippet(raw) {
  if (!raw) return '';

  // Convert literal "\n" or "\r\n" from SQL strings into actual line breaks
  let text = String(raw)
    .replace(/\\r\\n/g, '\n')
    .replace(/\\n/g, '\n')
    .replace(/\\t/g, '  ')
    .replace(/\r\n/g, '\n')
    .trim();

  // If a CSS rule block is crammed on one line (e.g., ".box { width: 200px; padding: 20px; }"),
  // expand it into crisp multi-line CSS while leaving HTML untouched.
  const lines = text.split('\n');
  const expanded = [];
  for (const line of lines) {
    const trimmed = line.trim();
    const isSingleLineCss =
      trimmed.includes('{') &&
      trimmed.includes('}') &&
      !trimmed.startsWith('<') &&
      !trimmed.startsWith('/*') &&
      !trimmed.startsWith('//') &&
      !trimmed.includes('$') &&
      !/^(if|else|elseif|for|foreach|while|function)\b/.test(trimmed);

    if (isSingleLineCss) {
      const openIdx = trimmed.indexOf('{');
      const closeIdx = trimmed.lastIndexOf('}');
      const selector = trimmed.slice(0, openIdx).trim();
      const body = trimmed.slice(openIdx + 1, closeIdx).trim();
      const tail = trimmed.slice(closeIdx + 1).trim();

      const decls = body
        .split(';')
        .map((d) => d.trim())
        .filter(Boolean);

      if (decls.length > 0) {
        expanded.push(`${selector} {`);
        for (const decl of decls) {
          expanded.push(`  ${decl};`);
        }
        expanded.push(tail ? `} ${tail}` : '}');
        continue;
      }
    }
    expanded.push(line);
  }

  return expanded.join('\n');
}

/**
 * Single-pass token-safe syntax highlighter for HTML & CSS code lines.
 * Never mutates already-emitted <span> markup.
 */
function highlightLine(rawLine) {
  const escaped = escapeHtml(rawLine);

  // Full-line comments (CSS, HTML, PHP)
  if (/^\s*(\/\*|\/\/|&lt;!--)/.test(escaped)) {
    return `<span class="tok-comment">${escaped}</span>`;
  }

  // Single-pass tokenizer matching comments, blanks, PHP tags/vars/keywords, strings, HTML tags, CSS props, or hex colors
  const tokenRegex =
    /(\/\*[\s\S]*?\*\/|\/\/.*$|&lt;!--[\s\S]*?--&gt;)|(___)|(&lt;\?php|\?&gt;)|("[^"]*"|'[^']*')|(\$[a-zA-Z_][a-zA-Z0-9_]*)|\b(echo|function|return|foreach|elseif|else|if|while|for|continue|break|as|true|false|null)\b|(&lt;\/?[a-zA-Z0-9!-]+|\/?&gt;)|(#[0-9a-fA-F]{3,6}\b)|(\b[a-z-]+(?=\s*:))/g;

  return escaped.replace(
    tokenRegex,
    (match, comment, blank, phpTag, str, phpVar, phpKw, tag, hex, cssProp) => {
      if (comment) return `<span class="tok-comment">${comment}</span>`;
      if (blank) return `<span class="tok-blank">${blank}</span>`;
      if (phpTag) return `<span class="tok-tag">${phpTag}</span>`;
      if (str) return `<span class="tok-string">${str}</span>`;
      if (phpVar) return `<span class="tok-value">${phpVar}</span>`;
      if (phpKw) return `<span class="tok-prop">${phpKw}</span>`;
      if (tag) return `<span class="tok-tag">${tag}</span>`;
      if (hex) return `<span class="tok-value">${hex}</span>`;
      if (cssProp) return `<span class="tok-prop">${cssProp}</span>`;
      return match;
    }
  );
}

/**
 * Renders formatted, numbered, multi-line code HTML into a <pre class="code-block"> element
 * or returns the HTML string for templates.
 */
export function renderCodeBlockHtml(raw) {
  const normalized = normalizeCodeSnippet(raw);
  const rawLines = normalized.split('\n');

  return rawLines
    .map((line, index) => {
      // Strip manual leading "1: " line prefixes if already present so the gutter displays clean numbers
      const stripped = line.replace(/^\s*\d+:\s?/, '');
      const lineNum = index + 1;
      return (
        `<div class="code-line">` +
        `<span class="code-line-num">${lineNum}</span>` +
        `<span class="code-line-text">${highlightLine(stripped) || ' '}</span>` +
        `</div>`
      );
    })
    .join('');
}

export function renderCodeIntoElement(el, raw) {
  if (!el) return;
  if (!raw) {
    el.innerHTML = '';
    el.classList.add('hidden');
    return;
  }
  el.innerHTML = renderCodeBlockHtml(raw);
  el.classList.remove('hidden');
}
