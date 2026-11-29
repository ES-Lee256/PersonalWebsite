/**
 * A small, safe Markdown renderer used by personal updates and the README
 * modal. Raw HTML in Markdown is escaped, not executed.
 */

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function decodeEntities(value) {
  return String(value)
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function safeUrl(value) {
  const url = String(value ?? '').trim();
  if (!url || /^(?:javascript|vbscript|data):/i.test(url)) {
    return '';
  }
  if (/^mailto:/i.test(url)) {
    return url;
  }
  if (/^https?:\/\//i.test(url) || url.startsWith('#') || url.startsWith('/')) {
    return url;
  }
  if (/^[a-z][a-z0-9+.-]*:/i.test(url)) {
    return '';
  }
  return url;
}

function inline(text) {
  const stash = [];
  const keep = (html) => {
    const key = `\u0000${stash.length}\u0000`;
    stash.push(html);
    return key;
  };

  let source = escapeHtml(String(text ?? ''));

  source = source.replace(/`([^`\n]+)`/g, (_, code) => keep(`<code>${code}</code>`));

  source = source.replace(
    /!\[([^\]]*)\]\(([^)\s]+)(?:\s+["'][^"']*["'])?\)/g,
    (_, alt, rawUrl) => {
      const url = safeUrl(decodeEntities(rawUrl));
      if (!url) {
        return keep(escapeHtml(decodeEntities(alt)));
      }
      return keep(
        `<img src="${escapeHtml(url)}" alt="${escapeHtml(decodeEntities(alt))}" loading="lazy">`,
      );
    },
  );

  source = source.replace(
    /\[([^\]]+)\]\(([^)\s]+)(?:\s+["'][^"']*["'])?\)/g,
    (_, label, rawUrl) => {
      const url = safeUrl(decodeEntities(rawUrl));
      if (!url) {
        return keep(label);
      }
      const external = /^https?:\/\//i.test(url);
      const attrs = external ? ' target="_blank" rel="noopener noreferrer"' : '';
      return keep(`<a href="${escapeHtml(url)}"${attrs}>${label}</a>`);
    },
  );

  source = source
    .replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>')
    .replace(/__([^_\n]+)__/g, '<strong>$1</strong>')
    .replace(/~~([^~\n]+)~~/g, '<del>$1</del>')
    .replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>')
    .replace(/(^|[^_])_([^_\n]+)_/g, '$1<em>$2</em>')
    .replace(/\n/g, '<br>');

  return source.replace(/\u0000(\d+)\u0000/g, (_, index) => stash[Number(index)] ?? '');
}

function isFence(line) {
  return /^\s*(```|~~~)/.test(line);
}

function isTableStart(lines, index) {
  const header = lines[index] ?? '';
  const separator = lines[index + 1] ?? '';
  return header.includes('|') && /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)+\|?\s*$/.test(separator);
}

function tableCells(line) {
  return line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((cell) => cell.trim());
}

function startsBlock(lines, index) {
  const line = lines[index] ?? '';
  if (!line.trim()) return true;
  if (isFence(line)) return true;
  if (/^\s{0,3}#{1,6}\s+/.test(line)) return true;
  if (/^\s{0,3}([-*_])(?:\s*\1){2,}\s*$/.test(line)) return true;
  if (/^\s{0,3}>\s?/.test(line)) return true;
  if (/^\s{0,3}([-*+]|\d+\.)\s+/.test(line)) return true;
  return isTableStart(lines, index);
}

/**
 * @param {string} markdown
 * @returns {string}
 */
export function renderMarkdown(markdown) {
  const lines = String(markdown ?? '').replace(/\r\n?/g, '\n').split('\n');
  const output = [];
  let index = 0;

  while (index < lines.length) {
    const line = lines[index];

    if (!line.trim()) {
      index += 1;
      continue;
    }

    const fence = line.match(/^\s*(```|~~~)\s*([^\s]*)\s*$/);
    if (fence) {
      const marker = fence[1];
      const language = /^[a-z0-9-]+$/i.test(fence[2]) ? fence[2] : '';
      const code = [];
      index += 1;
      while (index < lines.length && !new RegExp(`^\\s*${marker}\\s*$`).test(lines[index])) {
        code.push(lines[index]);
        index += 1;
      }
      index += 1;
      output.push(
        `<pre><code${language ? ` class="language-${language}"` : ''}>${escapeHtml(
          code.join('\n'),
        )}</code></pre>`,
      );
      continue;
    }

    const heading = line.match(/^\s{0,3}(#{1,6})\s+(.+?)\s*#*\s*$/);
    if (heading) {
      const level = heading[1].length;
      output.push(`<h${level}>${inline(heading[2])}</h${level}>`);
      index += 1;
      continue;
    }

    if (/^\s{0,3}([-*_])(?:\s*\1){2,}\s*$/.test(line)) {
      output.push('<hr>');
      index += 1;
      continue;
    }

    if (/^\s{0,3}>\s?/.test(line)) {
      const quote = [];
      while (index < lines.length && /^\s{0,3}>\s?/.test(lines[index])) {
        quote.push(lines[index].replace(/^\s{0,3}>\s?/, ''));
        index += 1;
      }
      output.push(`<blockquote>${renderMarkdown(quote.join('\n'))}</blockquote>`);
      continue;
    }

    if (isTableStart(lines, index)) {
      const headers = tableCells(lines[index]).map((cell) => inline(cell));
      index += 2;
      const rows = [];
      while (index < lines.length && lines[index].includes('|') && lines[index].trim()) {
        rows.push(tableCells(lines[index]).map((cell) => inline(cell)));
        index += 1;
      }
      output.push(
        `<div class="md-table-wrap"><table><thead><tr>${headers
          .map((cell) => `<th>${cell}</th>`)
          .join('')}</tr></thead><tbody>${rows
          .map(
            (row) =>
              `<tr>${row.map((cell) => `<td>${cell}</td>`).join('')}</tr>`,
          )
          .join('')}</tbody></table></div>`,
      );
      continue;
    }

    const listMatch = line.match(/^\s{0,3}([-*+]|\d+\.)\s+(.+)$/);
    if (listMatch) {
      const ordered = /^\d+\.$/.test(listMatch[1]);
      const items = [];
      while (index < lines.length) {
        const item = lines[index].match(/^\s{0,3}([-*+]|\d+\.)\s+(.+)$/);
        if (!item || /^\d+\.$/.test(item[1]) !== ordered) {
          break;
        }
        items.push(item[2]);
        index += 1;
      }
      const tag = ordered ? 'ol' : 'ul';
      output.push(
        `<${tag}>${items.map((item) => `<li>${inline(item)}</li>`).join('')}</${tag}>`,
      );
      continue;
    }

    const paragraph = [line];
    index += 1;
    while (index < lines.length && !startsBlock(lines, index)) {
      paragraph.push(lines[index]);
      index += 1;
    }
    output.push(`<p>${inline(paragraph.join('\n'))}</p>`);
  }

  return output.join('\n');
}

/**
 * Returns the first level-1 heading as the article title, and the rest of the
 * document with that line blanked so line numbers stay stable for videolocate.
 */
export function extractMarkdownTitle(markdown) {
  const lines = String(markdown ?? '').replace(/\r\n?/g, '\n').split('\n');
  let inFence = false;
  let fenceMarker = '';
  let titleLine = -1;
  let title = '';

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    const fence = line.match(/^\s*(```|~~~)/);
    if (fence) {
      if (!inFence) {
        inFence = true;
        fenceMarker = fence[1];
      } else if (line.includes(fenceMarker)) {
        inFence = false;
      }
      continue;
    }
    if (inFence) {
      continue;
    }
    const match = line.match(/^\s{0,3}#\s+(.+?)\s*#*\s*$/);
    if (match) {
      title = stripInlineMarkdown(match[1]);
      titleLine = index;
      break;
    }
  }

  if (titleLine === -1) {
    return { title: '', body: lines.join('\n') };
  }

  const bodyLines = [...lines];
  bodyLines[titleLine] = '';
  return { title, body: bodyLines.join('\n') };
}

function stripInlineMarkdown(value) {
  return String(value)
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/`([^`]*)`/g, '$1')
    .replace(/[*_~]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Plain-text extraction for card excerpts.
 */
export function markdownToPlainText(markdown) {
  return String(markdown ?? '')
    .replace(/\r\n?/g, '\n')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/^\s{0,6}#{1,6}\s+/gm, '')
    .replace(/^\s{0,3}>\s?/gm, '')
    .replace(/^\s{0,3}([-*+]|\d+\.)\s+/gm, '')
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/`([^`]*)`/g, '$1')
    .replace(/[*_~]/g, '')
    .replace(/\|/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}
