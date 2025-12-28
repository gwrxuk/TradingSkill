/**
 * Crypto Exchange - Place Order
 * 
 * Places a buy or sell order on the exchange.
 */

import { callMCPTool } from '../../src/client.js';

export type OrderSide = 'buy' | 'sell';
export type OrderType = 'market' | 'limit' | 'stop_loss' | 'take_profit';

export interface PlaceOrderInput {
  /** Trading pair symbol (e.g., 'BTC/USDT') */
  symbol: string;
  /** Order side: 'buy' or 'sell' */
  side: OrderSide;
  /** Order type */
  type: OrderType;
  /** Quantity to trade */
  quantity: number;
  /** Limit price (required for limit orders) */
  price?: number;
  /** Stop price (for stop orders) */
  stopPrice?: number;
  /** Take profit price */
  takeProfitPrice?: number;
  /** Stop loss price */
  stopLossPrice?: number;
  /** Exchange to use */
  exchange?: string;
}

export interface PlaceOrderResponse {
  /** Whether the order was placed successfully */
  success: boolean;
  /** Order ID */
  orderId: string;
  /** Client order ID */
  clientOrderId: string;
  /** Order status */
  status: 'new' | 'filled' | 'partially_filled' | 'cancelled' | 'rejected';
  /** Symbol */
  symbol: string;
  /** Order side */
  side: OrderSide;
  /** Order type */
  type: OrderType;
  /** Ordered quantity */
  quantity: number;
  /** Filled quantity */
  filledQuantity: number;
  /** Average fill price */
  avgPrice: number;
  /** Order creation timestamp */
  timestamp: number;
}

/**
 * Place an order on the exchange
 * 
 * @example
 * ```typescript
 * import * as exchange from './servers/crypto-exchange';
 * 
 * // Market buy order
 * const order = await exchange.placeOrder({
 *   symbol: 'BTC/USDT',
 *   side: 'buy',
 *   type: 'market',
 *   quantity: 0.01
 * });
 * 
 * console.log(`Order ${order.orderId} placed`);
 * console.log(`Filled at average price: $${order.avgPrice}`);
 * 
 * // Limit sell order
 * const limitOrder = await exchange.placeOrder({
 *   symbol: 'BTC/USDT',
 *   side: 'sell',
 *   type: 'limit',
 *   quantity: 0.01,
 *   price: 50000
 * });
 * ```
 */
export async function placeOrder(input: PlaceOrderInput): Promise<PlaceOrderResponse> {
  return callMCPTool<PlaceOrderResponse>('crypto_exchange__place_order', input);
}

