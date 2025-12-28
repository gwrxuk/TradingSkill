/**
 * Privacy-Preserving Tokenizer
 * 
 * Tokenizes sensitive data (PII) before it reaches the model,
 * and detokenizes it when sending to MCP tools.
 * 
 * This enables agents to work with sensitive data without
 * actually seeing the raw values.
 */

// Token store for mapping tokens to real values
const tokenStore = new Map<string, string>();
let tokenCounter = 0;

// Patterns for detecting PII
const PII_PATTERNS = {
  email: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g,
  phone: /\b\d{3}[-.]?\d{3}[-.]?\d{4}\b/g,
  ssn: /\b\d{3}-\d{2}-\d{4}\b/g,
  creditCard: /\b\d{4}[-\s]?\d{4}[-\s]?\d{4}[-\s]?\d{4}\b/g,
};

type PIIType = keyof typeof PII_PATTERNS;

/**
 * Generate a token for a PII type
 */
function generateToken(type: PIIType): string {
  tokenCounter++;
  return `[${type.toUpperCase()}_${tokenCounter}]`;
}

/**
 * Tokenize a string value, replacing PII with tokens
 */
function tokenizeString(value: string): string {
  let result = value;
  
  for (const [type, pattern] of Object.entries(PII_PATTERNS)) {
    result = result.replace(pattern, (match) => {
      const token = generateToken(type as PIIType);
      tokenStore.set(token, match);
      return token;
    });
  }
  
  return result;
}

/**
 * Recursively tokenize an object, replacing PII in string values
 */
export function tokenize<T>(data: T): T {
  if (data === null || data === undefined) {
    return data;
  }
  
  if (typeof data === 'string') {
    return tokenizeString(data) as T;
  }
  
  if (Array.isArray(data)) {
    return data.map(item => tokenize(item)) as T;
  }
  
  if (typeof data === 'object') {
    const result: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(data)) {
      result[key] = tokenize(value);
    }
    return result as T;
  }
  
  return data;
}

/**
 * Detokenize a string value, replacing tokens with real values
 */
function detokenizeString(value: string): string {
  let result = value;
  
  for (const [token, realValue] of tokenStore.entries()) {
    result = result.replace(token, realValue);
  }
  
  return result;
}

/**
 * Recursively detokenize an object, replacing tokens with real values
 */
export function detokenize<T>(data: T): T {
  if (data === null || data === undefined) {
    return data;
  }
  
  if (typeof data === 'string') {
    return detokenizeString(data) as T;
  }
  
  if (Array.isArray(data)) {
    return data.map(item => detokenize(item)) as T;
  }
  
  if (typeof data === 'object') {
    const result: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(data)) {
      result[key] = detokenize(value);
    }
    return result as T;
  }
  
  return data;
}

/**
 * Clear all stored tokens (for testing or privacy)
 */
export function clearTokenStore(): void {
  tokenStore.clear();
  tokenCounter = 0;
}

/**
 * Get the current token count (for monitoring)
 */
export function getTokenCount(): number {
  return tokenStore.size;
}

