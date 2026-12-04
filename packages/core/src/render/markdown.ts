import { Marked, type Token, type Tokens } from 'marked';

/** Isolated Marked instance: GFM, single newlines become line breaks (as typed in an email). */
const marked = new Marked({ gfm: true, breaks: true, async: false });

/** Converts Markdown to HTML. Raw HTML passes through: always sanitize the final output. */
export function markdownToHtml(markdown: string): string {
  const html = marked.parse(markdown, { async: false });
  if (typeof html !== 'string') throw new Error('Unexpected async Markdown rendering');
  return html;
}

const ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
};

function decodeEntities(text: string): string {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, entity: string) => {
    if (entity[0] === '#') {
      const code =
        entity[1] === 'x' || entity[1] === 'X'
          ? parseInt(entity.slice(2), 16)
          : parseInt(entity.slice(1), 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : match;
    }
    return ENTITIES[entity.toLowerCase()] ?? match;
  });
}

const stripTags = (html: string) =>
  decodeEntities(html.replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]*>/g, ''));

function inline(tokens: readonly Token[] | undefined): string {
  return (tokens ?? []).map(inlineToken).join('');
}

function inlineToken(token: Token): string {
  switch (token.type) {
    case 'escape':
      return token.text;
    case 'br':
      return '\n';
    case 'codespan':
      return decodeEntities(token.text);
    case 'html':
      return stripTags(token.text);
    case 'link': {
      const link = token as Tokens.Link;
      const label = inline(link.tokens);
      return label === link.href || link.href.startsWith('mailto:')
        ? label
        : `${label} (${link.href})`;
    }
    case 'image':
      return (token as Tokens.Image).text;
    case 'text':
      return 'tokens' in token && token.tokens ? inline(token.tokens) : decodeEntities(token.text);
    default:
      return 'tokens' in token && token.tokens ? inline(token.tokens) : decodeEntities(token.raw);
  }
}

function block(token: Token): string | undefined {
  switch (token.type) {
    case 'space':
    case 'def':
      return undefined;
    case 'hr':
      return '----------';
    case 'code':
      return token.text;
    case 'html':
      return stripTags(token.text).trim() || undefined;
    case 'blockquote':
      return blocks((token as Tokens.Blockquote).tokens)
        .split('\n')
        .map((line) => `> ${line}`)
        .join('\n');
    case 'list': {
      const list = token as Tokens.List;
      const start = typeof list.start === 'number' ? list.start : 1;
      return list.items
        .map((item, index) => {
          const bullet = list.ordered ? `${start + index}.` : '-';
          const text = blocks(item.tokens, '\n');
          return `${bullet} ${text.replace(/\n/g, '\n  ')}`;
        })
        .join('\n');
    }
    case 'table': {
      const table = token as Tokens.Table;
      const row = (cells: Tokens.TableCell[]) =>
        cells.map((cell) => inline(cell.tokens)).join(' | ');
      return [row(table.header), ...table.rows.map(row)].join('\n');
    }
    case 'heading':
    case 'paragraph':
      return inline((token as Tokens.Paragraph).tokens);
    default:
      return 'tokens' in token && token.tokens ? inline(token.tokens) : token.raw.trim();
  }
}

function blocks(tokens: readonly Token[], separator = '\n\n'): string {
  return tokens
    .map(block)
    .filter((text): text is string => text !== undefined && text !== '')
    .join(separator);
}

/** Converts Markdown to readable plain text (for the text/plain part and share fallbacks). */
export function toPlainText(markdown: string): string {
  return blocks(marked.lexer(markdown)).trim();
}
