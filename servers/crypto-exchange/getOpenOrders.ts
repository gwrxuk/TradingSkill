/**
 * Crypto Exchange - Get Open Orders
 * 
 * Retrieves all open orders for the account.
 */

import { callMCPTool } from '../../src/client.js';
import type { OrderSide, OrderType } from './placeOrder.js';

export interface GetOpenOrdersInput {
  /** Filter by trading pair (optional) */
  symbol?: string;
  /** Exchange to query */
  exchange?: string;
}

export interface Order {
  /** Order ID */
  orderId: string;
  /** Client order ID */
  clientOrderId: string;
  /** Trading pair symbol */
  symbol: string;
  /** Order side */
  side: OrderSide;
  /** Order type */
  type: OrderType;
  /** Order status */
  status: string;
  /** Original quantity */
  quantity: number;
  /** Filled quantity */
  filledQuantity: number;
  /** Limit price */
  price: number;
  /** Average fill price */
  avgPrice: number;
  /** Order creation timestamp */
  timestamp: number;
}

export interface GetOpenOrdersResponse {
  /** Array of open orders */
  orders: Order[];
}

/**
 * Get all open orders
 * 
 * @example
 * ```typescript
 * import * as exchange from './servers/crypto-exchange';
 * 
 * const { orders } = await exchange.getOpenOrders({ symbol: 'BTC/USDT' });
 * 
 * for (const order of orders) {
 *   console.log(`${order.side} ${order.quantity} @ $${order.price}`);
 * }
 * ```
 */
export async function getOpenOrders(input: GetOpenOrdersInput = {}): Promise<GetOpenOrdersResponse> {
  return callMCPTool<GetOpenOrdersResponse>('crypto_exchange__get_open_orders', input);
}

