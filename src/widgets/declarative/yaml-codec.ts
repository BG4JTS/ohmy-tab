const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

export type YamlParseResult =
  | { ok: true; data: unknown }
  | { ok: false; error: string; line: number; column: number };

class YamlSyntaxError extends Error {
  readonly line: number;
  readonly column: number;

  constructor(message: string, line: number, column = 1) {
    super(`Line ${line}, Col ${column}: ${message}`);
    this.name = 'YamlSyntaxError';
    this.line = line;
    this.column = column;
  }
}

interface RawLine {
  lineNo: number;
  indent: number;
  text: string;
}

function stripInlineComment(raw: string): string {
  let quote: '"' | "'" | null = null;
  for (let i = 0; i < raw.length; i += 1) {
    const ch = raw[i];
    if (quote) {
      if (ch === quote && raw[i - 1] !== '\\') quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      continue;
    }
    if (ch === '#' && (i === 0 || /\s/.test(raw[i - 1] ?? ''))) {
      return raw.slice(0, i).trimEnd();
    }
  }
  return raw.trimEnd();
}

function preprocessLines(source: string): RawLine[] {
  const lines = source.replace(/\r\n?/g, '\n').split('\n');
  const out: RawLine[] = [];
  for (let idx = 0; idx < lines.length; idx += 1) {
    const raw = lines[idx] ?? '';
    const lineNo = idx + 1;
    const leadingMatch = /^[ \t]*/.exec(raw);
    const leading = leadingMatch?.[0] ?? '';
    if (leading.includes('\t')) {
      throw new YamlSyntaxError(
        'Tabs are not allowed for indentation.',
        lineNo,
        leading.indexOf('\t') + 1,
      );
    }
    const stripped = stripInlineComment(raw.slice(leading.length));
    if (!stripped.trim() || stripped.trim() === '---' || stripped.trim() === '...') {
      continue;
    }
    out.push({ lineNo, indent: leading.length, text: stripped });
  }
  return out;
}

function splitFlowItems(inner: string, lineNo: number): string[] {
  const items: string[] = [];
  let current = '';
  let quote: '"' | "'" | null = null;
  let depth = 0;
  for (let i = 0; i < inner.length; i += 1) {
    const ch = inner[i] ?? '';
    if (quote) {
      current += ch;
      if (ch === quote && inner[i - 1] !== '\\') quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      current += ch;
      continue;
    }
    if (ch === '[' || ch === '{') depth += 1;
    else if (ch === ']' || ch === '}') depth -= 1;
    if (depth < 0) {
      throw new YamlSyntaxError(
        'Unexpected closing bracket in flow collection.',
        lineNo,
        i + 1,
      );
    }
    if (ch === ',' && depth === 0) {
      items.push(current.trim());
      current = '';
      continue;
    }
    current += ch;
  }
  if (quote || depth !== 0) {
    throw new YamlSyntaxError(
      'Unclosed quote or bracket in flow collection.',
      lineNo,
      1,
    );
  }
  if (current.trim()) items.push(current.trim());
  return items;
}

function findMappingColon(text: string): number {
  let quote: '"' | "'" | null = null;
  let depth = 0;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (quote) {
      if (ch === quote && text[i - 1] !== '\\') quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      continue;
    }
    if (ch === '[' || ch === '{') depth += 1;
    else if (ch === ']' || ch === '}') depth = Math.max(0, depth - 1);
    if (depth === 0 && ch === ':' && (i === text.length - 1 || text[i + 1] === ' ')) {
      return i;
    }
  }
  return -1;
}

function parseScalar(raw: string, lineNo: number): unknown {
  const t = raw.trim();
  if (t === '' || t === 'null' || t === '~') return null;
  if (t === 'true') return true;
  if (t === 'false') return false;

  if (t.startsWith('"')) {
    if (!t.endsWith('"') || t.length < 2) {
      throw new YamlSyntaxError('Unclosed double-quoted string.', lineNo, 1);
    }
    try {
      return JSON.parse(t);
    } catch {
      throw new YamlSyntaxError(
        'Invalid escape sequence in double-quoted string.',
        lineNo,
        1,
      );
    }
  }

  if (t.startsWith("'")) {
    if (!t.endsWith("'") || t.length < 2) {
      throw new YamlSyntaxError('Unclosed single-quoted string.', lineNo, 1);
    }
    return t.slice(1, -1).replaceAll("''", "'");
  }

  if (t.startsWith('[')) {
    if (!t.endsWith(']')) {
      throw new YamlSyntaxError('Unclosed flow sequence "[".', lineNo, 1);
    }
    const inner = t.slice(1, -1).trim();
    if (!inner) return [];
    return splitFlowItems(inner, lineNo).map((item) => parseScalar(item, lineNo));
  }

  if (t.startsWith('{')) {
    if (!t.endsWith('}')) {
      throw new YamlSyntaxError('Unclosed flow mapping "{".', lineNo, 1);
    }
    const inner = t.slice(1, -1).trim();
    if (!inner) return {};
    const obj: Record<string, unknown> = {};
    for (const pair of splitFlowItems(inner, lineNo)) {
      const colon = findMappingColon(pair);
      if (colon === -1) {
        throw new YamlSyntaxError(`Expected "key: value" in flow mapping.`, lineNo, 1);
      }
      const key = String(parseScalar(pair.slice(0, colon), lineNo));
      if (FORBIDDEN_KEYS.has(key)) {
        throw new YamlSyntaxError(`Forbidden key "${key}".`, lineNo, 1);
      }
      obj[key] = parseScalar(pair.slice(colon + 1), lineNo);
    }
    return obj;
  }

  if (/^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?$/.test(t)) {
    const n = Number(t);
    if (Number.isFinite(n)) return n;
  }

  return t;
}

class YamlParser {
  private readonly lines: RawLine[];
  private idx = 0;

  constructor(lines: RawLine[]) {
    this.lines = lines;
  }

  parse(): unknown {
    if (this.lines.length === 0) return null;
    const first = this.lines[0];
    if (!first) return null;
    const val = this.parseNode(first.indent);
    if (this.idx < this.lines.length) {
      const extra = this.lines[this.idx];
      throw new YamlSyntaxError(
        'Unexpected trailing content or invalid indentation.',
        extra?.lineNo ?? 1,
        (extra?.indent ?? 0) + 1,
      );
    }
    return val;
  }

  private parseNode(minIndent: number): unknown {
    const line = this.lines[this.idx];
    if (!line) return null;
    if (line.text === '-' || line.text.startsWith('- ')) {
      return this.parseSequence(line.indent);
    }
    if (findMappingColon(line.text) !== -1) {
      return this.parseMapping(line.indent);
    }
    if (line.indent < minIndent) return null;
    this.idx += 1;
    return parseScalar(line.text, line.lineNo);
  }

  private parseSequence(seqIndent: number): unknown[] {
    const arr: unknown[] = [];
    while (this.idx < this.lines.length) {
      const line = this.lines[this.idx];
      if (!line || line.indent < seqIndent) break;
      if (line.indent > seqIndent) {
        throw new YamlSyntaxError(
          'Unexpected indentation in sequence.',
          line.lineNo,
          line.indent + 1,
        );
      }
      if (!(line.text === '-' || line.text.startsWith('- '))) break;

      const rest = line.text.slice(1).trim();
      this.idx += 1;

      if (!rest) {
        const next = this.lines[this.idx];
        if (!next || next.indent <= seqIndent) {
          arr.push(null);
        } else {
          arr.push(this.parseNode(next.indent));
        }
        continue;
      }

      const colon = findMappingColon(rest);
      if (colon !== -1) {
        const itemIndent = seqIndent + 2;
        const obj: Record<string, unknown> = {};
        const key = this.parseKey(rest.slice(0, colon), line.lineNo);
        const valRaw = rest.slice(colon + 1).trim();
        obj[key] = this.parseMappingValue(valRaw, itemIndent, line.lineNo);
        this.mergeMappingEntries(obj, itemIndent);
        arr.push(obj);
      } else {
        arr.push(parseScalar(rest, line.lineNo));
      }
    }
    return arr;
  }

  private parseMapping(mapIndent: number): Record<string, unknown> {
    const obj: Record<string, unknown> = {};
    this.mergeMappingEntries(obj, mapIndent);
    return obj;
  }

  private mergeMappingEntries(obj: Record<string, unknown>, mapIndent: number): void {
    while (this.idx < this.lines.length) {
      const line = this.lines[this.idx];
      if (!line || line.indent < mapIndent) break;
      if (line.indent > mapIndent) {
        throw new YamlSyntaxError(
          'Unexpected indentation in mapping.',
          line.lineNo,
          line.indent + 1,
        );
      }
      if (line.text === '-' || line.text.startsWith('- ')) break;

      const colon = findMappingColon(line.text);
      if (colon === -1) {
        throw new YamlSyntaxError(
          'Expected "key: value" mapping entry.',
          line.lineNo,
          line.indent + 1,
        );
      }
      const key = this.parseKey(line.text.slice(0, colon), line.lineNo);
      if (Object.hasOwn(obj, key)) {
        throw new YamlSyntaxError(
          `Duplicate key "${key}".`,
          line.lineNo,
          line.indent + 1,
        );
      }
      const valRaw = line.text.slice(colon + 1).trim();
      this.idx += 1;
      obj[key] = this.parseMappingValue(valRaw, mapIndent, line.lineNo);
    }
  }

  private parseKey(rawKey: string, lineNo: number): string {
    const parsed = parseScalar(rawKey, lineNo);
    const key = String(parsed ?? '').trim();
    if (!key) {
      throw new YamlSyntaxError('Empty mapping key.', lineNo, 1);
    }
    if (FORBIDDEN_KEYS.has(key)) {
      throw new YamlSyntaxError(`Forbidden key "${key}".`, lineNo, 1);
    }
    return key;
  }

  private parseMappingValue(
    valRaw: string,
    parentIndent: number,
    lineNo: number,
  ): unknown {
    if (valRaw === '|' || valRaw === '>') {
      const folded = valRaw === '>';
      const blockLines: string[] = [];
      let blockIndent: number | null = null;
      while (this.idx < this.lines.length) {
        const next = this.lines[this.idx];
        if (!next || next.indent <= parentIndent) break;
        if (blockIndent === null) blockIndent = next.indent;
        const pad = ' '.repeat(Math.max(0, next.indent - blockIndent));
        blockLines.push(`${pad}${next.text}`);
        this.idx += 1;
      }
      return blockLines.join(folded ? ' ' : '\n');
    }

    if (valRaw !== '') {
      return parseScalar(valRaw, lineNo);
    }

    const next = this.lines[this.idx];
    if (!next || next.indent <= parentIndent) {
      return null;
    }
    return this.parseNode(next.indent);
  }
}

export function parseYaml(source: string): YamlParseResult {
  try {
    const lines = preprocessLines(source);
    const parser = new YamlParser(lines);
    return { ok: true, data: parser.parse() };
  } catch (err) {
    if (err instanceof YamlSyntaxError) {
      return { ok: false, error: err.message, line: err.line, column: err.column };
    }
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'YAML parse error.',
      line: 1,
      column: 1,
    };
  }
}

function needsQuotes(str: string): boolean {
  if (str === '') return true;
  if (str === 'true' || str === 'false' || str === 'null' || str === '~') return true;
  if (/^-?(?:0|[1-9]\d*)(?:\.\d+)?$/.test(str)) return true;
  if (/^\s|\s$/.test(str)) return true;
  if (/[:#[\]{}&*!|>'"%@`,?]/.test(str)) return true;
  if (str.includes('\n')) return true;
  return false;
}

function serializeYamlValue(value: unknown, level: number): string {
  const pad = '  '.repeat(level);
  if (value === null || value === undefined) return 'null';
  if (typeof value === 'boolean' || typeof value === 'number') return String(value);
  if (typeof value === 'string') {
    return needsQuotes(value) ? JSON.stringify(value) : value;
  }
  if (Array.isArray(value)) {
    if (value.length === 0) return '[]';
    return value
      .map((item) => {
        if (item !== null && typeof item === 'object') {
          const nested = serializeYamlValue(item, level + 1);
          if (Array.isArray(item) && item.length === 0) return `${pad}- []`;
          if (!Array.isArray(item) && Object.keys(item).length === 0)
            return `${pad}- {}`;
          const firstLine = nested.slice((level + 1) * 2);
          return `${pad}- ${firstLine}`;
        }
        return `${pad}- ${serializeYamlValue(item, level + 1)}`;
      })
      .join('\n');
  }
  if (typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>).filter(
      ([k, v]) => !FORBIDDEN_KEYS.has(k) && v !== undefined,
    );
    if (entries.length === 0) return '{}';
    return entries
      .map(([k, v]) => {
        const safeKey = needsQuotes(k) ? JSON.stringify(k) : k;
        if (v !== null && typeof v === 'object') {
          if (Array.isArray(v) && v.length === 0) return `${pad}${safeKey}: []`;
          if (!Array.isArray(v) && Object.keys(v).length === 0)
            return `${pad}${safeKey}: {}`;
          return `${pad}${safeKey}:\n${serializeYamlValue(v, level + 1)}`;
        }
        return `${pad}${safeKey}: ${serializeYamlValue(v, level + 1)}`;
      })
      .join('\n');
  }
  return 'null';
}

export function stringifyYaml(value: unknown): string {
  return `${serializeYamlValue(value, 0)}\n`;
}

export function yamlToJson(
  source: string,
):
  | { ok: true; json: string; data: unknown }
  | { ok: false; error: string; line: number; column: number } {
  const parsed = parseYaml(source);
  if (!parsed.ok) return parsed;
  return { ok: true, json: JSON.stringify(parsed.data, null, 2), data: parsed.data };
}

export function jsonToYaml(
  rawJson: string,
): { ok: true; yaml: string; data: unknown } | { ok: false; error: string } {
  try {
    const data: unknown = JSON.parse(rawJson);
    return { ok: true, yaml: stringifyYaml(data), data };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Invalid JSON.',
    };
  }
}
