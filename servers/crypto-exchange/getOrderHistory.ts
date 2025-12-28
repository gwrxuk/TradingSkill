/**
 * Crypto Exchange - Get Order History
 * 
 * Retrieves historical orders for the account.
 */

import { callMCPTool } from '../../src/client.js';
import type { Order } from './getOpenOrders.js';

export interface GetOrderHistoryInput {
  /** Filter by trading pair (optional) */
  symbol?: string;
  /** Start time for history (timestamp) */
  startTime?: number;
  /** End time for history (timestamp) */
  endTime?: number;
  /** Maximum number of orders to return */
  limit?: number;
  /** Exchange to query */
  exchange?: string;
}

export interface GetOrderHistoryResponse {
  /** Array of historical orders */
  orders: Order[];
}

/**
 * Get order history
 * 
 * @example
 * ```typescript
 * import * as exchange from './servers/crypto-exchange';
 * 
 * // Get last 7 days of orders
 * const startTime = Date.now() - 7 * 24 * 60 * 60 * 1000;
 * const { orders } = await exchange.getOrderHistory({ 
 *   symbol: 'BTC/USDT',
 *   startTime,
 *   limit: 100
 * });
 * 
 * const filledOrders = orders.filter(o => o.status === 'filled');
 * console.log(`${filledOrders.length} filled orders in the last week`);
 * ```
 */
export async function getOrderHistory(input: GetOrderHistoryInput = {}): Promise<GetOrderHistoryResponse> {
  return callMCPTool<GetOrderHistoryResponse>('crypto_exchange__get_order_history', input);
}

