/**
 * Skill: Auto Trade
 * 
 * A reusable skill for executing automatic cryptocurrency trades
 * based on technical analysis signals.
 */

import * as exchange from '../../servers/crypto-exchange/index.js';
import { combinedSignal } from '../../src/trading/signals.js';
import { evaluateSignal, type StrategyConfig } from '../../src/trading/strategies.js';
import { TransactionLogger, type Transaction } from '../../src/trading/logger.js';

export interface AutoTradeInput {
  /** Symbol to trade */
  symbol: string;
  /** Position size in USDT */
  positionSize?: number;
  /** Minimum confidence to trade */
  minConfidence?: number;
  /** Minimum signal strength */
  minStrength?: 'weak' | 'moderate' | 'strong';
  /** Stop loss percentage */
  stopLossPercent?: number;
  /** Take profit percentage */
  takeProfitPercent?: number;
  /** Log file path */
  logPath?: string;
}

export interface AutoTradeResult {
  /** Whether a trade was executed */
  traded: boolean;
  /** Trade action taken */
  action: 'buy' | 'sell' | 'hold';
  /** Order ID if traded */
  orderId?: string;
  /** Entry/exit price */
  price?: number;
  /** Quantity traded */
  quantity?: number;
  /** Signal details */
  signal: {
    type: string;
    strength: string;
    confidence: number;
    reason: string;
  };
  /** Log file path */
  logPath?: string;
}

/**
 * Execute an automatic trade based on technical analysis
 */
export async function autoTrade(input: AutoTradeInput): Promise<AutoTradeResult> {
  const {
    symbol,
    positionSize = 100,
    minConfidence = 0.6,
    minStrength = 'moderate',
    stopLossPercent = 0.02,
    takeProfitPercent = 0.04,
    logPath = 'workspace/auto-trades.csv',
  } = input;
  
  // Get market data
  const { klines } = await exchange.getKlines({
    symbol,
    interval: '1h',
    limit: 100,
  });
  
  // Generate combined signal
  const signal = combinedSignal(klines);
  
  // Evaluate with strategy
  const strategyConfig: Partial<StrategyConfig> = {
    symbol,
    basePositionSize: positionSize,
    maxPositionSize: positionSize * 10,
    minConfidence,
    minStrength,
    stopLossPercent,
    takeProfitPercent,
  };
  
  const decision = evaluateSignal(signal, strategyConfig);
  
  const result: AutoTradeResult = {
    traded: false,
    action: decision.action,
    signal: {
      type: signal.type,
      strength: signal.strength,
      confidence: signal.confidence,
      reason: signal.reason,
    },
    logPath,
  };
  
  if (!decision.shouldTrade || !decision.position) {
    return result;
  }
  
  // Get current price
  const { ticker } = await exchange.getPrice({ symbol });
  const quantity = decision.position.adjustedSize / ticker.price;
  
  // Execute trade
  const order = await exchange.placeOrder({
    symbol,
    side: decision.action as 'buy' | 'sell',
    type: 'market',
    quantity,
  });
  
  result.traded = true;
  result.orderId = order.orderId;
  result.price = order.avgPrice;
  result.quantity = quantity;
  
  // Log transaction
  const logger = new TransactionLogger(logPath);
  await logger.initialize();
  
  const transaction: Transaction = {
    timestamp: new Date().toISOString(),
    symbol,
    action: decision.action.toUpperCase() as 'BUY' | 'SELL',
    price: order.avgPrice,
    quantity,
    value: order.avgPrice * quantity,
    fee: order.avgPrice * quantity * 0.001,
    orderId: order.orderId,
    status: 'FILLED',
    signalType: signal.type,
    signalStrength: signal.strength,
    signalConfidence: signal.confidence,
    reason: signal.reason,
    stopLoss: decision.position.stopLoss,
    takeProfit: decision.position.takeProfit,
    pnl: 0,
    pnlPercent: 0,
    portfolioValue: 0,
  };
  
  await logger.logTransaction(transaction);
  
  return result;
}

/**
 * Analyze a symbol without trading
 */
export async function analyzeSymbol(symbol: string): Promise<{
  price: number;
  change24h: number;
  signal: {
    type: string;
    strength: string;
    confidence: number;
    reason: string;
    indicators: Record<string, number>;
  };
}> {
  // Get market data
  const [{ ticker }, { klines }] = await Promise.all([
    exchange.getPrice({ symbol }),
    exchange.getKlines({ symbol, interval: '1h', limit: 100 }),
  ]);
  
  const signal = combinedSignal(klines);
  
  return {
    price: ticker.price,
    change24h: ticker.change24h,
    signal: {
      type: signal.type,
      strength: signal.strength,
      confidence: signal.confidence,
      reason: signal.reason,
      indicators: signal.indicators,
    },
  };
}

