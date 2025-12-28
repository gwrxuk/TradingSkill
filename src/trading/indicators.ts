/**
 * Technical Indicators for Trading
 * 
 * A collection of technical analysis indicators used for
 * generating trading signals.
 */

import type { Kline } from '../../servers/crypto-exchange/getKlines.js';

/**
 * Simple Moving Average (SMA)
 */
export function sma(data: number[], period: number): number[] {
  const result: number[] = [];
  
  for (let i = 0; i < data.length; i++) {
    if (i < period - 1) {
      result.push(NaN);
    } else {
      const slice = data.slice(i - period + 1, i + 1);
      const avg = slice.reduce((a, b) => a + b, 0) / period;
      result.push(avg);
    }
  }
  
  return result;
}

/**
 * Exponential Moving Average (EMA)
 */
export function ema(data: number[], period: number): number[] {
  const result: number[] = [];
  const multiplier = 2 / (period + 1);
  
  // Start with SMA for the first value
  let prevEma = data.slice(0, period).reduce((a, b) => a + b, 0) / period;
  
  for (let i = 0; i < data.length; i++) {
    if (i < period - 1) {
      result.push(NaN);
    } else if (i === period - 1) {
      result.push(prevEma);
    } else {
      const currentEma = (data[i] - prevEma) * multiplier + prevEma;
      result.push(currentEma);
      prevEma = currentEma;
    }
  }
  
  return result;
}

/**
 * Relative Strength Index (RSI)
 */
export function rsi(data: number[], period: number = 14): number[] {
  const result: number[] = [];
  const gains: number[] = [];
  const losses: number[] = [];
  
  // Calculate price changes
  for (let i = 1; i < data.length; i++) {
    const change = data[i] - data[i - 1];
    gains.push(change > 0 ? change : 0);
    losses.push(change < 0 ? -change : 0);
  }
  
  // Calculate RSI
  for (let i = 0; i < data.length; i++) {
    if (i < period) {
      result.push(NaN);
    } else {
      const avgGain = gains.slice(i - period, i).reduce((a, b) => a + b, 0) / period;
      const avgLoss = losses.slice(i - period, i).reduce((a, b) => a + b, 0) / period;
      
      if (avgLoss === 0) {
        result.push(100);
      } else {
        const rs = avgGain / avgLoss;
        result.push(100 - (100 / (1 + rs)));
      }
    }
  }
  
  return result;
}

/**
 * Moving Average Convergence Divergence (MACD)
 */
export interface MACDResult {
  macd: number[];
  signal: number[];
  histogram: number[];
}

export function macd(
  data: number[],
  fastPeriod: number = 12,
  slowPeriod: number = 26,
  signalPeriod: number = 9
): MACDResult {
  const fastEma = ema(data, fastPeriod);
  const slowEma = ema(data, slowPeriod);
  
  const macdLine: number[] = [];
  for (let i = 0; i < data.length; i++) {
    macdLine.push(fastEma[i] - slowEma[i]);
  }
  
  const signalLine = ema(macdLine.filter(v => !isNaN(v)), signalPeriod);
  
  // Pad signal line to match length
  const paddedSignal: number[] = [];
  let signalIdx = 0;
  for (let i = 0; i < macdLine.length; i++) {
    if (isNaN(macdLine[i])) {
      paddedSignal.push(NaN);
    } else if (signalIdx < signalLine.length) {
      paddedSignal.push(signalLine[signalIdx++]);
    } else {
      paddedSignal.push(NaN);
    }
  }
  
  const histogram: number[] = [];
  for (let i = 0; i < macdLine.length; i++) {
    histogram.push(macdLine[i] - paddedSignal[i]);
  }
  
  return { macd: macdLine, signal: paddedSignal, histogram };
}

/**
 * Bollinger Bands
 */
export interface BollingerBandsResult {
  upper: number[];
  middle: number[];
  lower: number[];
}

export function bollingerBands(
  data: number[],
  period: number = 20,
  stdDev: number = 2
): BollingerBandsResult {
  const middle = sma(data, period);
  const upper: number[] = [];
  const lower: number[] = [];
  
  for (let i = 0; i < data.length; i++) {
    if (i < period - 1) {
      upper.push(NaN);
      lower.push(NaN);
    } else {
      const slice = data.slice(i - period + 1, i + 1);
      const mean = middle[i];
      const variance = slice.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / period;
      const std = Math.sqrt(variance);
      
      upper.push(mean + stdDev * std);
      lower.push(mean - stdDev * std);
    }
  }
  
  return { upper, middle, lower };
}

/**
 * Average True Range (ATR) - for volatility measurement
 */
export function atr(klines: Kline[], period: number = 14): number[] {
  const trueRanges: number[] = [];
  
  for (let i = 0; i < klines.length; i++) {
    if (i === 0) {
      trueRanges.push(klines[i].high - klines[i].low);
    } else {
      const tr = Math.max(
        klines[i].high - klines[i].low,
        Math.abs(klines[i].high - klines[i - 1].close),
        Math.abs(klines[i].low - klines[i - 1].close)
      );
      trueRanges.push(tr);
    }
  }
  
  return sma(trueRanges, period);
}

/**
 * Stochastic Oscillator
 */
export interface StochasticResult {
  k: number[];
  d: number[];
}

export function stochastic(
  klines: Kline[],
  kPeriod: number = 14,
  dPeriod: number = 3
): StochasticResult {
  const kValues: number[] = [];
  
  for (let i = 0; i < klines.length; i++) {
    if (i < kPeriod - 1) {
      kValues.push(NaN);
    } else {
      const slice = klines.slice(i - kPeriod + 1, i + 1);
      const high = Math.max(...slice.map(k => k.high));
      const low = Math.min(...slice.map(k => k.low));
      const close = klines[i].close;
      
      if (high === low) {
        kValues.push(50);
      } else {
        kValues.push(((close - low) / (high - low)) * 100);
      }
    }
  }
  
  const dValues = sma(kValues.filter(v => !isNaN(v)), dPeriod);
  
  // Pad D values
  const paddedD: number[] = [];
  let dIdx = 0;
  for (let i = 0; i < kValues.length; i++) {
    if (isNaN(kValues[i])) {
      paddedD.push(NaN);
    } else if (dIdx < dValues.length) {
      paddedD.push(dValues[dIdx++]);
    } else {
      paddedD.push(NaN);
    }
  }
  
  return { k: kValues, d: paddedD };
}

/**
 * Volume Weighted Average Price (VWAP)
 */
export function vwap(klines: Kline[]): number[] {
  const result: number[] = [];
  let cumulativeTPV = 0;
  let cumulativeVolume = 0;
  
  for (const kline of klines) {
    const typicalPrice = (kline.high + kline.low + kline.close) / 3;
    cumulativeTPV += typicalPrice * kline.volume;
    cumulativeVolume += kline.volume;
    
    result.push(cumulativeVolume > 0 ? cumulativeTPV / cumulativeVolume : typicalPrice);
  }
  
  return result;
}

