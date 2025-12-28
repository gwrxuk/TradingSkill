/**
 * Crypto Exchange MCP Server Wrapper
 * 
 * Provides TypeScript interfaces for interacting with cryptocurrency
 * exchanges through the MCP protocol. Supports multiple exchanges
 * like Binance, Coinbase, Kraken, etc.
 */

export { getPrice } from './getPrice.js';
export { getOrderBook } from './getOrderBook.js';
export { getBalance } from './getBalance.js';
export { placeOrder } from './placeOrder.js';
export { cancelOrder } from './cancelOrder.js';
export { getOpenOrders } from './getOpenOrders.js';
export { getOrderHistory } from './getOrderHistory.js';
export { getKlines } from './getKlines.js';

// Re-export types
export type { GetPriceInput, GetPriceResponse, TickerPrice } from './getPrice.js';
export type { GetOrderBookInput, GetOrderBookResponse, OrderBookEntry } from './getOrderBook.js';
export type { GetBalanceInput, GetBalanceResponse, AssetBalance } from './getBalance.js';
export type { PlaceOrderInput, PlaceOrderResponse, OrderSide, OrderType } from './placeOrder.js';
export type { CancelOrderInput, CancelOrderResponse } from './cancelOrder.js';
export type { GetOpenOrdersInput, GetOpenOrdersResponse, Order } from './getOpenOrders.js';
export type { GetOrderHistoryInput, GetOrderHistoryResponse } from './getOrderHistory.js';
export type { GetKlinesInput, GetKlinesResponse, Kline } from './getKlines.js';

