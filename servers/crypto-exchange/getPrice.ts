/**
 * Crypto Exchange - Get Price
 * 
 * Retrieves the current price for a trading pair.
 */

import { callMCPTool } from '../../src/client.js';

export interface GetPriceInput {
  /** Trading pair symbol (e.g., 'BTC/USDT', 'ETH/BTC') */
  symbol: string;
  /** Exchange to query (default: 'binance') */
  exchange?: string;
}

export interface TickerPrice {
  /** Trading pair symbol */
  symbol: string;
  /** Current price */
  price: number;
  /** 24h price change percentage */
  change24h: number;
  /** 24h high price */
  high24h: number;
  /** 24h low price */
  low24h: number;
  /** 24h trading volume */
  volume24h: number;
  /** Timestamp of the price data */
  timestamp: number;
}

export interface GetPriceResponse {
  ticker: TickerPrice;
}

/**
 * Get current price for a trading pair
 * 
 * @example
 * ```typescript
 * import * as exchange from './servers/crypto-exchange';
 * 
 * const { ticker } = await exchange.getPrice({ symbol: 'BTC/USDT' });
 * console.log(`BTC price: $${ticker.price}`);
 * console.log(`24h change: ${ticker.change24h}%`);
 * ```
 */
export async function getPrice(input: GetPriceInput): Promise<GetPriceResponse> {
  return callMCPTool<GetPriceResponse>('crypto_exchange__get_price', input);
}

