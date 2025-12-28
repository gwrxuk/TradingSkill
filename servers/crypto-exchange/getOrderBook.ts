/**
 * Crypto Exchange - Get Order Book
 * 
 * Retrieves the order book (bids and asks) for a trading pair.
 */

import { callMCPTool } from '../../src/client.js';

export interface GetOrderBookInput {
  /** Trading pair symbol (e.g., 'BTC/USDT') */
  symbol: string;
  /** Number of price levels to retrieve (default: 20) */
  limit?: number;
  /** Exchange to query */
  exchange?: string;
}

export interface OrderBookEntry {
  /** Price level */
  price: number;
  /** Quantity at this price */
  quantity: number;
}

export interface GetOrderBookResponse {
  /** Trading pair symbol */
  symbol: string;
  /** Buy orders (bids) */
  bids: OrderBookEntry[];
  /** Sell orders (asks) */
  asks: OrderBookEntry[];
  /** Timestamp */
  timestamp: number;
}

/**
 * Get order book for a trading pair
 * 
 * @example
 * ```typescript
 * import * as exchange from './servers/crypto-exchange';
 * 
 * const orderBook = await exchange.getOrderBook({ 
 *   symbol: 'BTC/USDT', 
 *   limit: 10 
 * });
 * 
 * console.log('Best bid:', orderBook.bids[0]);
 * console.log('Best ask:', orderBook.asks[0]);
 * const spread = orderBook.asks[0].price - orderBook.bids[0].price;
 * console.log('Spread:', spread);
 * ```
 */
export async function getOrderBook(input: GetOrderBookInput): Promise<GetOrderBookResponse> {
  return callMCPTool<GetOrderBookResponse>('crypto_exchange__get_order_book', input);
}

