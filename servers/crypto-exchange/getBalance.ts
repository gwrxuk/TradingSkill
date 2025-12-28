/**
 * Crypto Exchange - Get Balance
 * 
 * Retrieves account balances for all or specific assets.
 */

import { callMCPTool } from '../../src/client.js';

export interface GetBalanceInput {
  /** Specific asset to query (optional, returns all if not specified) */
  asset?: string;
  /** Exchange to query */
  exchange?: string;
}

export interface AssetBalance {
  /** Asset symbol (e.g., 'BTC', 'ETH', 'USDT') */
  asset: string;
  /** Available balance (not in orders) */
  free: number;
  /** Locked balance (in open orders) */
  locked: number;
  /** Total balance */
  total: number;
  /** USD equivalent value */
  usdValue: number;
}

export interface GetBalanceResponse {
  /** Array of asset balances */
  balances: AssetBalance[];
  /** Total portfolio value in USD */
  totalUsdValue: number;
  /** Timestamp */
  timestamp: number;
}

/**
 * Get account balances
 * 
 * @example
 * ```typescript
 * import * as exchange from './servers/crypto-exchange';
 * 
 * const { balances, totalUsdValue } = await exchange.getBalance({});
 * console.log(`Total portfolio value: $${totalUsdValue}`);
 * 
 * for (const balance of balances) {
 *   if (balance.total > 0) {
 *     console.log(`${balance.asset}: ${balance.total} ($${balance.usdValue})`);
 *   }
 * }
 * ```
 */
export async function getBalance(input: GetBalanceInput = {}): Promise<GetBalanceResponse> {
  return callMCPTool<GetBalanceResponse>('crypto_exchange__get_balance', input);
}

