/**
 * Trading Signal Generators
 * 
 * Functions that analyze market data and generate trading signals
 * based on technical indicators and market conditions.
 */

import type { Kline } from '../../servers/crypto-exchange/getKlines.js';
import { sma, ema, rsi, macd, bollingerBands, stochastic, atr } from './indicators.js';

export type SignalType = 'buy' | 'sell' | 'hold';
export type SignalStrength = 'weak' | 'moderate' | 'strong';

export interface TradingSignal {
  type: SignalType;
  strength: SignalStrength;
  price: number;
  reason: string;
  indicators: Record<string, number>;
  timestamp: number;
  confidence: number;
}

/**
 * Moving Average Crossover Strategy
 * 
 * Generates signals based on fast/slow moving average crossovers.
 */
export function maCrossoverSignal(
  klines: Kline[],
  fastPeriod: number = 9,
  slowPeriod: number = 21
): TradingSignal {
  const closes = klines.map(k => k.close);
  const fastMa = ema(closes, fastPeriod);
  const slowMa = ema(closes, slowPeriod);
  
  const currentFast = fastMa[fastMa.length - 1];
  const currentSlow = slowMa[slowMa.length - 1];
  const prevFast = fastMa[fastMa.length - 2];
  const prevSlow = slowMa[slowMa.length - 2];
  
  const currentPrice = closes[closes.length - 1];
  
  let type: SignalType = 'hold';
  let strength: SignalStrength = 'weak';
  let reason = 'No crossover detected';
  let confidence = 0.5;
  
  // Bullish crossover
  if (prevFast <= prevSlow && currentFast > currentSlow) {
    type = 'buy';
    const diff = (currentFast - currentSlow) / currentSlow;
    strength = diff > 0.02 ? 'strong' : diff > 0.01 ? 'moderate' : 'weak';
    reason = `Bullish MA crossover: EMA${fastPeriod} crossed above EMA${slowPeriod}`;
    confidence = 0.6 + diff * 5;
  }
  // Bearish crossover
  else if (prevFast >= prevSlow && currentFast < currentSlow) {
    type = 'sell';
    const diff = (currentSlow - currentFast) / currentSlow;
    strength = diff > 0.02 ? 'strong' : diff > 0.01 ? 'moderate' : 'weak';
    reason = `Bearish MA crossover: EMA${fastPeriod} crossed below EMA${slowPeriod}`;
    confidence = 0.6 + diff * 5;
  }
  
  return {
    type,
    strength,
    price: currentPrice,
    reason,
    indicators: {
      [`ema${fastPeriod}`]: currentFast,
      [`ema${slowPeriod}`]: currentSlow,
    },
    timestamp: Date.now(),
    confidence: Math.min(confidence, 1),
  };
}

/**
 * RSI Strategy
 * 
 * Generates signals based on RSI overbought/oversold levels.
 */
export function rsiSignal(
  klines: Kline[],
  period: number = 14,
  oversold: number = 30,
  overbought: number = 70
): TradingSignal {
  const closes = klines.map(k => k.close);
  const rsiValues = rsi(closes, period);
  
  const currentRsi = rsiValues[rsiValues.length - 1];
  const prevRsi = rsiValues[rsiValues.length - 2];
  const currentPrice = closes[closes.length - 1];
  
  let type: SignalType = 'hold';
  let strength: SignalStrength = 'weak';
  let reason = `RSI at ${currentRsi.toFixed(1)} - neutral zone`;
  let confidence = 0.5;
  
  // Oversold bounce
  if (currentRsi < oversold) {
    if (currentRsi > prevRsi) {
      type = 'buy';
      strength = currentRsi < 20 ? 'strong' : currentRsi < 25 ? 'moderate' : 'weak';
      reason = `RSI oversold bounce: ${currentRsi.toFixed(1)} (turning up from oversold)`;
      confidence = 0.7 + (oversold - currentRsi) / 100;
    }
  }
  // Overbought reversal
  else if (currentRsi > overbought) {
    if (currentRsi < prevRsi) {
      type = 'sell';
      strength = currentRsi > 80 ? 'strong' : currentRsi > 75 ? 'moderate' : 'weak';
      reason = `RSI overbought reversal: ${currentRsi.toFixed(1)} (turning down from overbought)`;
      confidence = 0.7 + (currentRsi - overbought) / 100;
    }
  }
  
  return {
    type,
    strength,
    price: currentPrice,
    reason,
    indicators: { rsi: currentRsi },
    timestamp: Date.now(),
    confidence: Math.min(confidence, 1),
  };
}

/**
 * MACD Strategy
 * 
 * Generates signals based on MACD crossovers and histogram.
 */
export function macdSignal(klines: Kline[]): TradingSignal {
  const closes = klines.map(k => k.close);
  const { macd: macdLine, signal: signalLine, histogram } = macd(closes);
  
  const currentMacd = macdLine[macdLine.length - 1];
  const currentSignal = signalLine[signalLine.length - 1];
  const currentHist = histogram[histogram.length - 1];
  const prevMacd = macdLine[macdLine.length - 2];
  const prevSignal = signalLine[signalLine.length - 2];
  const prevHist = histogram[histogram.length - 2];
  const currentPrice = closes[closes.length - 1];
  
  let type: SignalType = 'hold';
  let strength: SignalStrength = 'weak';
  let reason = 'MACD neutral';
  let confidence = 0.5;
  
  // Bullish crossover
  if (prevMacd <= prevSignal && currentMacd > currentSignal) {
    type = 'buy';
    const histChange = currentHist - prevHist;
    strength = histChange > 0.5 ? 'strong' : histChange > 0.2 ? 'moderate' : 'weak';
    reason = 'MACD bullish crossover';
    confidence = 0.65 + histChange / 2;
  }
  // Bearish crossover
  else if (prevMacd >= prevSignal && currentMacd < currentSignal) {
    type = 'sell';
    const histChange = prevHist - currentHist;
    strength = histChange > 0.5 ? 'strong' : histChange > 0.2 ? 'moderate' : 'weak';
    reason = 'MACD bearish crossover';
    confidence = 0.65 + histChange / 2;
  }
  // Histogram momentum
  else if (currentHist > 0 && currentHist > prevHist) {
    type = 'buy';
    strength = 'weak';
    reason = 'MACD histogram increasing (bullish momentum)';
    confidence = 0.55;
  } else if (currentHist < 0 && currentHist < prevHist) {
    type = 'sell';
    strength = 'weak';
    reason = 'MACD histogram decreasing (bearish momentum)';
    confidence = 0.55;
  }
  
  return {
    type,
    strength,
    price: currentPrice,
    reason,
    indicators: {
      macd: currentMacd,
      signal: currentSignal,
      histogram: currentHist,
    },
    timestamp: Date.now(),
    confidence: Math.min(confidence, 1),
  };
}

/**
 * Bollinger Bands Strategy
 * 
 * Generates signals based on price touching bands.
 */
export function bollingerSignal(klines: Kline[], period: number = 20): TradingSignal {
  const closes = klines.map(k => k.close);
  const { upper, middle, lower } = bollingerBands(closes, period);
  
  const currentPrice = closes[closes.length - 1];
  const prevPrice = closes[closes.length - 2];
  const currentUpper = upper[upper.length - 1];
  const currentLower = lower[lower.length - 1];
  const currentMiddle = middle[middle.length - 1];
  
  const bandWidth = (currentUpper - currentLower) / currentMiddle;
  const percentB = (currentPrice - currentLower) / (currentUpper - currentLower);
  
  let type: SignalType = 'hold';
  let strength: SignalStrength = 'weak';
  let reason = 'Price within Bollinger Bands';
  let confidence = 0.5;
  
  // Price touching lower band (potential buy)
  if (currentPrice <= currentLower && prevPrice > currentLower) {
    type = 'buy';
    strength = bandWidth > 0.1 ? 'strong' : bandWidth > 0.05 ? 'moderate' : 'weak';
    reason = 'Price touched lower Bollinger Band (potential reversal)';
    confidence = 0.65;
  }
  // Price touching upper band (potential sell)
  else if (currentPrice >= currentUpper && prevPrice < currentUpper) {
    type = 'sell';
    strength = bandWidth > 0.1 ? 'strong' : bandWidth > 0.05 ? 'moderate' : 'weak';
    reason = 'Price touched upper Bollinger Band (potential reversal)';
    confidence = 0.65;
  }
  // Price bouncing off middle band
  else if (Math.abs(currentPrice - currentMiddle) / currentMiddle < 0.005) {
    if (currentPrice > prevPrice) {
      type = 'buy';
      strength = 'weak';
      reason = 'Price bouncing off middle Bollinger Band (upward)';
      confidence = 0.55;
    } else {
      type = 'sell';
      strength = 'weak';
      reason = 'Price bouncing off middle Bollinger Band (downward)';
      confidence = 0.55;
    }
  }
  
  return {
    type,
    strength,
    price: currentPrice,
    reason,
    indicators: {
      upper: currentUpper,
      middle: currentMiddle,
      lower: currentLower,
      percentB,
      bandWidth,
    },
    timestamp: Date.now(),
    confidence: Math.min(confidence, 1),
  };
}

/**
 * Combined Multi-Indicator Strategy
 * 
 * Aggregates signals from multiple strategies for a more robust signal.
 */
export function combinedSignal(klines: Kline[]): TradingSignal {
  const signals = [
    maCrossoverSignal(klines),
    rsiSignal(klines),
    macdSignal(klines),
    bollingerSignal(klines),
  ];
  
  const currentPrice = klines[klines.length - 1].close;
  
  // Count buy/sell signals
  let buyScore = 0;
  let sellScore = 0;
  const reasons: string[] = [];
  const indicators: Record<string, number> = {};
  
  for (const signal of signals) {
    const weight = signal.strength === 'strong' ? 3 : signal.strength === 'moderate' ? 2 : 1;
    
    if (signal.type === 'buy') {
      buyScore += weight * signal.confidence;
      reasons.push(`BUY: ${signal.reason}`);
    } else if (signal.type === 'sell') {
      sellScore += weight * signal.confidence;
      reasons.push(`SELL: ${signal.reason}`);
    }
    
    Object.assign(indicators, signal.indicators);
  }
  
  const totalScore = buyScore + sellScore;
  let type: SignalType = 'hold';
  let strength: SignalStrength = 'weak';
  let confidence = 0.5;
  
  if (buyScore > sellScore && buyScore >= 2) {
    type = 'buy';
    const dominance = buyScore / (totalScore || 1);
    strength = dominance > 0.8 ? 'strong' : dominance > 0.6 ? 'moderate' : 'weak';
    confidence = 0.5 + dominance * 0.4;
  } else if (sellScore > buyScore && sellScore >= 2) {
    type = 'sell';
    const dominance = sellScore / (totalScore || 1);
    strength = dominance > 0.8 ? 'strong' : dominance > 0.6 ? 'moderate' : 'weak';
    confidence = 0.5 + dominance * 0.4;
  }
  
  return {
    type,
    strength,
    price: currentPrice,
    reason: reasons.length > 0 ? reasons.join(' | ') : 'No clear signals',
    indicators: {
      ...indicators,
      buyScore,
      sellScore,
    },
    timestamp: Date.now(),
    confidence: Math.min(confidence, 1),
  };
}

