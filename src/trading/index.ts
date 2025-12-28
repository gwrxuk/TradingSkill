/**
 * Trading Module - Main Entry Point
 * 
 * Exports all trading-related functionality including indicators,
 * signals, strategies, and the automatic executor.
 */

// Technical indicators
export {
  sma,
  ema,
  rsi,
  macd,
  bollingerBands,
  atr,
  stochastic,
  vwap,
  type MACDResult,
  type BollingerBandsResult,
  type StochasticResult,
} from './indicators.js';

// Trading signals
export {
  maCrossoverSignal,
  rsiSignal,
  macdSignal,
  bollingerSignal,
  combinedSignal,
  type TradingSignal,
  type SignalType,
  type SignalStrength,
} from './signals.js';

// Trading strategies
export {
  evaluateSignal,
  calculateGridLevels,
  shouldDCABuy,
  type StrategyConfig,
  type TradeDecision,
  type PositionSize,
  type GridConfig,
  type DCAConfig,
} from './strategies.js';

// Automatic executor
export {
  TradingExecutor,
  startAutoTrading,
  type ExecutorConfig,
  type ExecutorState,
  type Position,
} from './executor.js';

// Transaction logging
export {
  TransactionLogger,
  type Transaction,
} from './logger.js';

