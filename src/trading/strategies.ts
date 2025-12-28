/**
 * Trading Strategies
 * 
 * Complete trading strategies that combine signal generation
 * with position sizing and risk management.
 */

import type { TradingSignal, SignalStrength } from './signals.js';

export interface PositionSize {
  /** Base position size in quote currency (e.g., USDT) */
  baseSize: number;
  /** Adjusted size based on signal strength */
  adjustedSize: number;
  /** Maximum allowed size (risk limit) */
  maxSize: number;
  /** Stop loss price */
  stopLoss: number;
  /** Take profit price */
  takeProfit: number;
  /** Risk/reward ratio */
  riskRewardRatio: number;
}

export interface StrategyConfig {
  /** Symbol to trade */
  symbol: string;
  /** Base position size in quote currency */
  basePositionSize: number;
  /** Maximum position size (risk limit) */
  maxPositionSize: number;
  /** Risk percentage per trade (e.g., 0.02 = 2%) */
  riskPerTrade: number;
  /** Minimum signal confidence to trade */
  minConfidence: number;
  /** Minimum signal strength to trade */
  minStrength: SignalStrength;
  /** Stop loss percentage */
  stopLossPercent: number;
  /** Take profit percentage */
  takeProfitPercent: number;
  /** Enable trailing stop */
  trailingStop: boolean;
  /** Trailing stop percentage */
  trailingStopPercent: number;
}

export interface TradeDecision {
  /** Whether to execute the trade */
  shouldTrade: boolean;
  /** Trade action */
  action: 'buy' | 'sell' | 'hold';
  /** Position sizing */
  position?: PositionSize;
  /** Reasoning for the decision */
  reason: string;
  /** Signal that triggered the decision */
  signal: TradingSignal;
  /** Strategy configuration used */
  config: StrategyConfig;
}

const DEFAULT_CONFIG: StrategyConfig = {
  symbol: 'BTC/USDT',
  basePositionSize: 100, // $100 per trade
  maxPositionSize: 1000, // Max $1000 per trade
  riskPerTrade: 0.02, // 2% risk per trade
  minConfidence: 0.6,
  minStrength: 'moderate',
  stopLossPercent: 0.02, // 2% stop loss
  takeProfitPercent: 0.04, // 4% take profit (2:1 R/R)
  trailingStop: true,
  trailingStopPercent: 0.015,
};

/**
 * Evaluate a trading signal and make a trade decision
 */
export function evaluateSignal(
  signal: TradingSignal,
  config: Partial<StrategyConfig> = {}
): TradeDecision {
  const fullConfig: StrategyConfig = { ...DEFAULT_CONFIG, ...config };
  
  // Check minimum requirements
  const strengthRank: Record<SignalStrength, number> = {
    weak: 1,
    moderate: 2,
    strong: 3,
  };
  
  const meetsStrength = strengthRank[signal.strength] >= strengthRank[fullConfig.minStrength];
  const meetsConfidence = signal.confidence >= fullConfig.minConfidence;
  
  if (signal.type === 'hold' || !meetsStrength || !meetsConfidence) {
    return {
      shouldTrade: false,
      action: 'hold',
      reason: !meetsStrength 
        ? `Signal strength (${signal.strength}) below minimum (${fullConfig.minStrength})`
        : !meetsConfidence 
          ? `Confidence (${(signal.confidence * 100).toFixed(1)}%) below minimum (${fullConfig.minConfidence * 100}%)`
          : signal.reason,
      signal,
      config: fullConfig,
    };
  }
  
  // Calculate position sizing
  const position = calculatePosition(signal, fullConfig);
  
  return {
    shouldTrade: true,
    action: signal.type,
    position,
    reason: signal.reason,
    signal,
    config: fullConfig,
  };
}

/**
 * Calculate position size based on signal and risk parameters
 */
function calculatePosition(
  signal: TradingSignal,
  config: StrategyConfig
): PositionSize {
  // Adjust size based on signal strength
  const strengthMultiplier: Record<SignalStrength, number> = {
    weak: 0.5,
    moderate: 0.75,
    strong: 1.0,
  };
  
  const confidenceMultiplier = signal.confidence;
  const adjustedSize = Math.min(
    config.basePositionSize * strengthMultiplier[signal.strength] * confidenceMultiplier,
    config.maxPositionSize
  );
  
  // Calculate stop loss and take profit
  const stopLoss = signal.type === 'buy'
    ? signal.price * (1 - config.stopLossPercent)
    : signal.price * (1 + config.stopLossPercent);
  
  const takeProfit = signal.type === 'buy'
    ? signal.price * (1 + config.takeProfitPercent)
    : signal.price * (1 - config.takeProfitPercent);
  
  const riskRewardRatio = config.takeProfitPercent / config.stopLossPercent;
  
  return {
    baseSize: config.basePositionSize,
    adjustedSize,
    maxSize: config.maxPositionSize,
    stopLoss,
    takeProfit,
    riskRewardRatio,
  };
}

/**
 * Grid Trading Strategy Configuration
 */
export interface GridConfig {
  symbol: string;
  upperPrice: number;
  lowerPrice: number;
  gridLevels: number;
  totalInvestment: number;
}

/**
 * Calculate grid trading levels
 */
export function calculateGridLevels(config: GridConfig): Array<{
  price: number;
  quantity: number;
  type: 'buy' | 'sell';
}> {
  const { upperPrice, lowerPrice, gridLevels, totalInvestment } = config;
  const priceStep = (upperPrice - lowerPrice) / (gridLevels - 1);
  const amountPerGrid = totalInvestment / gridLevels;
  
  const levels = [];
  
  for (let i = 0; i < gridLevels; i++) {
    const price = lowerPrice + priceStep * i;
    const quantity = amountPerGrid / price;
    
    levels.push({
      price,
      quantity,
      type: i < gridLevels / 2 ? 'buy' as const : 'sell' as const,
    });
  }
  
  return levels;
}

/**
 * DCA (Dollar Cost Averaging) Strategy
 */
export interface DCAConfig {
  symbol: string;
  amount: number;
  interval: 'hourly' | 'daily' | 'weekly';
  maxTotalInvestment: number;
}

export function shouldDCABuy(
  config: DCAConfig,
  currentInvestment: number,
  lastBuyTime: number
): boolean {
  if (currentInvestment >= config.maxTotalInvestment) {
    return false;
  }
  
  const intervalMs: Record<string, number> = {
    hourly: 3600000,
    daily: 86400000,
    weekly: 604800000,
  };
  
  const timeSinceLastBuy = Date.now() - lastBuyTime;
  return timeSinceLastBuy >= intervalMs[config.interval];
}

