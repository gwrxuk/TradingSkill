/**
 * Crypto Exchange - Get Klines (Candlestick Data)
 * 
 * Retrieves historical candlestick data for technical analysis.
 */

import { callMCPTool } from '../../src/client.js';

export type KlineInterval = '1m' | '5m' | '15m' | '30m' | '1h' | '4h' | '1d' | '1w';

export interface GetKlinesInput {
  /** Trading pair symbol */
  symbol: string;
  /** Candlestick interval */
  interval: KlineInterval;
  /** Number of candles to retrieve */
  limit?: number;
  /** Start time (timestamp) */
  startTime?: number;
  /** End time (timestamp) */
  endTime?: number;
  /** Exchange to query */
  exchange?: string;
}

export interface Kline {
  /** Candle open time */
  openTime: number;
  /** Open price */
  open: number;
  /** High price */
  high: number;
  /** Low price */
  low: number;
  /** Close price */
  close: number;
  /** Trading volume */
  volume: number;
  /** Candle close time */
  closeTime: number;
  /** Quote asset volume */
  quoteVolume: number;
  /** Number of trades */
  trades: number;
}

export interface GetKlinesResponse {
  /** Trading pair symbol */
  symbol: string;
  /** Candlestick interval */
  interval: KlineInterval;
  /** Array of candlestick data */
  klines: Kline[];
}

/**
 * Get candlestick/kline data for technical analysis
 * 
 * @example
 * ```typescript
 * import * as exchange from './servers/crypto-exchange';
 * 
 * const { klines } = await exchange.getKlines({
 *   symbol: 'BTC/USDT',
 *   interval: '1h',
 *   limit: 100
 * });
 * 
 * // Calculate simple moving average
 * const closes = klines.map(k => k.close);
 * const sma20 = closes.slice(-20).reduce((a, b) => a + b, 0) / 20;
 * console.log(`20-period SMA: $${sma20.toFixed(2)}`);
 * ```
 */
export async function getKlines(input: GetKlinesInput): Promise<GetKlinesResponse> {
  return callMCPTool<GetKlinesResponse>('crypto_exchange__get_klines', input);
}

