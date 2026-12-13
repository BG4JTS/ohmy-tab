/**
 * CSP-safe recursive-descent arithmetic evaluator (zero eval / Function).
 * Supports +, -, *, /, %, ^, unary +/-, and parentheses.
 */
export function evaluateSafeMath(expression: string): string | null {
  const input = expression.trim();
  if (!input || input.length > 120 || !/^[0-9+\-*/%^().\s]+$/.test(input)) {
    return null;
  }

  let pos = 0;

  function skipWs() {
    while (pos < input.length && /\s/.test(input[pos] ?? '')) {
      pos += 1;
    }
  }

  function parseExpression(): number {
    let left = parseTerm();
    while (true) {
      skipWs();
      const ch = input[pos];
      if (ch === '+') {
        pos += 1;
        left += parseTerm();
      } else if (ch === '-') {
        pos += 1;
        left -= parseTerm();
      } else {
        break;
      }
    }
    return left;
  }

  function parseTerm(): number {
    let left = parsePower();
    while (true) {
      skipWs();
      const ch = input[pos];
      if (ch === '*') {
        pos += 1;
        left *= parsePower();
      } else if (ch === '/') {
        pos += 1;
        const right = parsePower();
        if (right === 0) throw new Error('Division by zero');
        left /= right;
      } else if (ch === '%') {
        pos += 1;
        const right = parsePower();
        if (right === 0) throw new Error('Modulo by zero');
        left %= right;
      } else {
        break;
      }
    }
    return left;
  }

  function parsePower(): number {
    const base = parseUnary();
    skipWs();
    if (input[pos] === '^') {
      pos += 1;
      const exp = parsePower();
      return base ** exp;
    }
    return base;
  }

  function parseUnary(): number {
    skipWs();
    if (input[pos] === '+') {
      pos += 1;
      return parseUnary();
    }
    if (input[pos] === '-') {
      pos += 1;
      return -parseUnary();
    }
    return parsePrimary();
  }

  function parsePrimary(): number {
    skipWs();
    if (input[pos] === '(') {
      pos += 1;
      const val = parseExpression();
      skipWs();
      if (input[pos] !== ')') {
        throw new Error('Missing closing parenthesis');
      }
      pos += 1;
      return val;
    }

    const start = pos;
    let seenDot = false;
    while (pos < input.length) {
      const ch = input[pos] ?? '';
      if (ch >= '0' && ch <= '9') {
        pos += 1;
      } else if (ch === '.' && !seenDot) {
        seenDot = true;
        pos += 1;
      } else {
        break;
      }
    }

    if (pos === start) {
      throw new Error('Unexpected token');
    }
    const num = Number(input.slice(start, pos));
    if (!Number.isFinite(num)) {
      throw new Error('Non-finite number');
    }
    return num;
  }

  try {
    const result = parseExpression();
    skipWs();
    if (pos !== input.length || !Number.isFinite(result)) {
      return null;
    }
    // Round floating point noise like 0.1 + 0.2
    const rounded = Math.round(result * 1e10) / 1e10;
    return String(rounded);
  } catch {
    return null;
  }
}
