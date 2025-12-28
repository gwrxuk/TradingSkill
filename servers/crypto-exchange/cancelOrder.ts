/**
 * Crypto Exchange - Cancel Order
 * 
 * Cancels an open order on the exchange.
 */

import { callMCPTool } from '../../src/client.js';

export interface CancelOrderInput {
  /** Trading pair symbol */
  symbol: string;
  /** Order ID to cancel */
  orderId: string;
  /** Exchange to use */
  exchange?: string;
}

export interface CancelOrderResponse {
  /** Whether cancellation was successful */
  success: boolean;
  /** Order ID */
  orderId: string;
  /** Order status after cancellation */
  status: string;
  /** Timestamp */
  timestamp: number;
}

/**
 * Cancel an open order
 * 
 * @example
 * ```typescript
 * import * as exchange from './servers/crypto-exchange';
 * 
 * const result = await exchange.cancelOrder({
 *   symbol: 'BTC/USDT',
 *   orderId: '12345'
 * });
 * 
 * if (result.success) {
 *   console.log('Order cancelled successfully');
 * }
 * ```
 */
export async function cancelOrder(input: CancelOrderInput): Promise<CancelOrderResponse> {
  return callMCPTool<CancelOrderResponse>('crypto_exchange__cancel_order', input);
}

