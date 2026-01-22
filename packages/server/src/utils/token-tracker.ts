import * as fs from 'fs';
import * as path from 'path';

// Token usage data structure
interface TokenUsage {
  input_tokens: number;
  output_tokens: number;
  cache_read_input_tokens: number;
}

// Session-level token tracking
interface SessionTokenData {
  totalInputTokens: number;
  totalOutputTokens: number;
  lastInputTokens: number;
  lastOutputTokens: number;
  lastCacheReadTokens: number;
}

// Get token file path in ~/.work/token-counts/
function getTokenFilePath(sessionId: string): string {
  const tokenDir = path.join(process.env.HOME || '~', '.work', 'token-counts');
  // Create directory if it doesn't exist
  if (!fs.existsSync(tokenDir)) {
    fs.mkdirSync(tokenDir, { recursive: true });
  }
  return path.join(tokenDir, `${sessionId}.json`);
}

// Update token usage for a session
export function updateSessionTokens(sessionId: string, usage: TokenUsage): SessionTokenData | null {
  // Skip if both input and output tokens are 0
  if ((usage.input_tokens || 0) === 0 && (usage.output_tokens || 0) === 0) {
    return null;
  }

  // Skip if input tokens are less than 10k (likely background/short requests)
  if ((usage.input_tokens || 0) < 10000) {
    return null;
  }

  const tokenFile = getTokenFilePath(sessionId);

  // Read existing data or create new
  let current: SessionTokenData;
  try {
    if (fs.existsSync(tokenFile)) {
      const data = fs.readFileSync(tokenFile, 'utf8');
      current = JSON.parse(data);
    } else {
      current = {
        totalInputTokens: 0,
        totalOutputTokens: 0,
        lastInputTokens: 0,
        lastOutputTokens: 0,
        lastCacheReadTokens: 0,
      };
    }
  } catch (error) {
    console.error(`[TOKEN TRACKER] Error reading token file:`, error);
    current = {
      totalInputTokens: 0,
      totalOutputTokens: 0,
      lastInputTokens: 0,
      lastOutputTokens: 0,
      lastCacheReadTokens: 0,
    };
  }

  // Update totals
  current.totalInputTokens += usage.input_tokens || 0;
  current.totalOutputTokens += usage.output_tokens || 0;

  // Store last usage for display
  current.lastInputTokens = usage.input_tokens || 0;
  current.lastOutputTokens = usage.output_tokens || 0;
  current.lastCacheReadTokens = usage.cache_read_input_tokens || 0;

  // Write back to file
  try {
    fs.writeFileSync(tokenFile, JSON.stringify(current, null, 2));
    console.log(`[TOKEN TRACKER] Session ${sessionId}: Input=${current.lastInputTokens}, Output=${current.lastOutputTokens}, Total Input=${current.totalInputTokens}, Total Output=${current.totalOutputTokens}`);
  } catch (error) {
    console.error(`[TOKEN TRACKER] Error writing token file:`, error);
  }

  return current;
}

// Get current token usage for a session
export function getSessionTokens(sessionId: string): SessionTokenData | null {
  const tokenFile = getTokenFilePath(sessionId);
  try {
    if (fs.existsSync(tokenFile)) {
      const data = fs.readFileSync(tokenFile, 'utf8');
      return JSON.parse(data);
    }
  } catch (error) {
    console.error(`[TOKEN TRACKER] Error reading token file:`, error);
  }
  return null;
}