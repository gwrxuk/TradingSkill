/**
 * Skill: Crypto Data Analysis
 * 
 * Standardized workflows for analyzing cryptocurrency market data.
 * Provides pattern recognition, statistical analysis, and trend identification.
 */

import * as exchange from '../../servers/crypto-exchange/index.js';
import { sma, ema, rsi, bollingerBands, atr } from '../../src/trading/indicators.js';
import type { Kline } from '../../servers/crypto-exchange/getKlines.js';

export interface AnalyzeMarketDataInput {
  /** Trading pairs to analyze */
  symbols: string[];
  /** Candle interval */
  timeframe?: '1m' | '5m' | '15m' | '30m' | '1h' | '4h' | '1d' | '1w';
  /** Number of periods to analyze */
  period?: number;
  /** Include correlation analysis */
  includeCorrelation?: boolean;
  /** Include volatility metrics */
  includeVolatility?: boolean;
}

export interface SymbolAnalysis {
  currentPrice: number;
  priceChange: number;
  priceChangePercent: number;
  trend: 'bullish' | 'bearish' | 'sideways';
  support: number;
  resistance: number;
  volatility: number;
  volume24h: number;
  rsi: number;
  signals: string[];
}

export interface AnalysisResult {
  summary: {
    totalSymbols: number;
    timeRange: { start: string; end: string };
    overallTrend: 'bullish' | 'bearish' | 'sideways';
    analyzedAt: string;
  };
  symbols: Record<string, SymbolAnalysis>;
  correlations: Record<string, number>;
  statistics: {
    bestPerformer: string;
    worstPerformer: string;
    averageVolatility: number;
    marketSentiment: number;
  };
  recommendations: string[];
}

/**
 * Analyze market data for multiple symbols
 */
export async function analyzeMarketData(input: AnalyzeMarketDataInput): Promise<AnalysisResult> {
  const {
    symbols,
    timeframe = '1d',
    period = 30,
    includeCorrelation = true,
    includeVolatility = true,
  } = input;
  
  const symbolData: Record<string, Kline[]> = {};
  const symbolAnalysis: Record<string, SymbolAnalysis> = {};
  
  // Fetch data for all symbols
  for (const symbol of symbols) {
    const { klines } = await exchange.getKlines({
      symbol,
      interval: timeframe,
      limit: period,
    });
    symbolData[symbol] = klines;
  }
  
  // Analyze each symbol
  for (const [symbol, klines] of Object.entries(symbolData)) {
    const analysis = analyzeSymbol(klines, includeVolatility);
    symbolAnalysis[symbol] = analysis;
  }
  
  // Calculate correlations
  const correlations: Record<string, number> = {};
  if (includeCorrelation && symbols.length > 1) {
    for (let i = 0; i < symbols.length; i++) {
      for (let j = i + 1; j < symbols.length; j++) {
        const key = `${symbols[i].split('/')[0]}-${symbols[j].split('/')[0]}`;
        correlations[key] = calculateCorrelation(
          symbolData[symbols[i]].map(k => k.close),
          symbolData[symbols[j]].map(k => k.close)
        );
      }
    }
  }
  
  // Determine overall trend
  const bullishCount = Object.values(symbolAnalysis).filter(s => s.trend === 'bullish').length;
  const bearishCount = Object.values(symbolAnalysis).filter(s => s.trend === 'bearish').length;
  const overallTrend = bullishCount > bearishCount ? 'bullish' 
    : bearishCount > bullishCount ? 'bearish' 
    : 'sideways';
  
  // Calculate statistics
  const performances = Object.entries(symbolAnalysis)
    .map(([symbol, data]) => ({ symbol, change: data.priceChangePercent }));
  performances.sort((a, b) => b.change - a.change);
  
  const avgVolatility = Object.values(symbolAnalysis)
    .reduce((sum, s) => sum + s.volatility, 0) / symbols.length;
  
  const marketSentiment = Object.values(symbolAnalysis)
    .reduce((sum, s) => sum + (s.rsi - 50), 0) / symbols.length / 50;
  
  // Generate recommendations
  const recommendations = generateRecommendations(symbolAnalysis, overallTrend, avgVolatility);
  
  // Get time range
  const allKlines = Object.values(symbolData).flat();
  const timestamps = allKlines.map(k => k.openTime);
  
  return {
    summary: {
      totalSymbols: symbols.length,
      timeRange: {
        start: new Date(Math.min(...timestamps)).toISOString(),
        end: new Date(Math.max(...timestamps)).toISOString(),
      },
      overallTrend,
      analyzedAt: new Date().toISOString(),
    },
    symbols: symbolAnalysis,
    correlations,
    statistics: {
      bestPerformer: performances[0]?.symbol || '',
      worstPerformer: performances[performances.length - 1]?.symbol || '',
      averageVolatility: avgVolatility,
      marketSentiment,
    },
    recommendations,
  };
}

/**
 * Analyze a single symbol's kline data
 */
function analyzeSymbol(klines: Kline[], includeVolatility: boolean): SymbolAnalysis {
  const closes = klines.map(k => k.close);
  const highs = klines.map(k => k.high);
  const lows = klines.map(k => k.low);
  
  const currentPrice = closes[closes.length - 1];
  const startPrice = closes[0];
  const priceChange = currentPrice - startPrice;
  const priceChangePercent = (priceChange / startPrice) * 100;
  
  // Calculate indicators
  const ema9 = ema(closes, 9);
  const ema21 = ema(closes, 21);
  const rsiValues = rsi(closes, 14);
  const { upper, lower } = bollingerBands(closes, 20);
  
  const currentEma9 = ema9[ema9.length - 1];
  const currentEma21 = ema21[ema21.length - 1];
  const currentRsi = rsiValues[rsiValues.length - 1];
  
  // Determine trend
  let trend: 'bullish' | 'bearish' | 'sideways' = 'sideways';
  if (currentEma9 > currentEma21 && currentPrice > currentEma9) {
    trend = 'bullish';
  } else if (currentEma9 < currentEma21 && currentPrice < currentEma9) {
    trend = 'bearish';
  }
  
  // Calculate support and resistance
  const recentLows = lows.slice(-10);
  const recentHighs = highs.slice(-10);
  const support = Math.min(...recentLows);
  const resistance = Math.max(...recentHighs);
  
  // Calculate volatility
  let volatility = 0;
  if (includeVolatility) {
    const atrValues = atr(klines, 14);
    const currentAtr = atrValues[atrValues.length - 1];
    volatility = (currentAtr / currentPrice) * 100;
  }
  
  // Calculate 24h volume (sum of recent volumes)
  const volume24h = klines.slice(-24).reduce((sum, k) => sum + k.volume, 0);
  
  // Generate signals
  const signals: string[] = [];
  
  if (currentRsi < 30) {
    signals.push('RSI oversold - potential buy opportunity');
  } else if (currentRsi > 70) {
    signals.push('RSI overbought - potential sell signal');
  }
  
  if (currentPrice <= lower[lower.length - 1]) {
    signals.push('Price at lower Bollinger Band');
  } else if (currentPrice >= upper[upper.length - 1]) {
    signals.push('Price at upper Bollinger Band');
  }
  
  if (currentEma9 > currentEma21 && ema9[ema9.length - 2] <= ema21[ema21.length - 2]) {
    signals.push('Bullish EMA crossover');
  } else if (currentEma9 < currentEma21 && ema9[ema9.length - 2] >= ema21[ema21.length - 2]) {
    signals.push('Bearish EMA crossover');
  }
  
  return {
    currentPrice,
    priceChange,
    priceChangePercent,
    trend,
    support,
    resistance,
    volatility,
    volume24h,
    rsi: currentRsi,
    signals,
  };
}

/**
 * Calculate Pearson correlation coefficient
 */
function calculateCorrelation(x: number[], y: number[]): number {
  const n = Math.min(x.length, y.length);
  if (n === 0) return 0;
  
  const meanX = x.reduce((a, b) => a + b, 0) / n;
  const meanY = y.reduce((a, b) => a + b, 0) / n;
  
  let numerator = 0;
  let denomX = 0;
  let denomY = 0;
  
  for (let i = 0; i < n; i++) {
    const dx = x[i] - meanX;
    const dy = y[i] - meanY;
    numerator += dx * dy;
    denomX += dx * dx;
    denomY += dy * dy;
  }
  
  const denominator = Math.sqrt(denomX * denomY);
  return denominator === 0 ? 0 : numerator / denominator;
}

/**
 * Generate trading recommendations based on analysis
 */
function generateRecommendations(
  analysis: Record<string, SymbolAnalysis>,
  overallTrend: string,
  avgVolatility: number
): string[] {
  const recommendations: string[] = [];
  
  // Overall market recommendation
  if (overallTrend === 'bullish') {
    recommendations.push('Market shows bullish momentum - consider long positions');
  } else if (overallTrend === 'bearish') {
    recommendations.push('Market shows bearish pressure - reduce exposure or consider shorts');
  } else {
    recommendations.push('Market is ranging - wait for clearer direction');
  }
  
  // Volatility-based recommendation
  if (avgVolatility > 5) {
    recommendations.push('High volatility detected - use tighter stop losses');
  } else if (avgVolatility < 2) {
    recommendations.push('Low volatility environment - expect breakout soon');
  }
  
  // Symbol-specific recommendations
  for (const [symbol, data] of Object.entries(analysis)) {
    if (data.rsi < 30 && data.trend !== 'bearish') {
      recommendations.push(`${symbol}: Oversold conditions - potential reversal`);
    }
    if (data.rsi > 70 && data.trend !== 'bullish') {
      recommendations.push(`${symbol}: Overbought conditions - consider taking profits`);
    }
    if (data.signals.includes('Bullish EMA crossover')) {
      recommendations.push(`${symbol}: New bullish crossover - momentum shifting up`);
    }
  }
  
  return recommendations;
}

/**
 * Quick summary of a single symbol
 */
export async function getQuickSummary(symbol: string): Promise<{
  price: number;
  change24h: number;
  trend: string;
  rsi: number;
  recommendation: string;
}> {
  const result = await analyzeMarketData({
    symbols: [symbol],
    timeframe: '1h',
    period: 24,
  });
  
  const data = result.symbols[symbol];
  
  let recommendation = 'Hold';
  if (data.rsi < 30) recommendation = 'Consider buying';
  else if (data.rsi > 70) recommendation = 'Consider selling';
  else if (data.trend === 'bullish') recommendation = 'Bullish - watch for entries';
  else if (data.trend === 'bearish') recommendation = 'Bearish - wait for reversal';
  
  return {
    price: data.currentPrice,
    change24h: data.priceChangePercent,
    trend: data.trend,
    rsi: data.rsi,
    recommendation,
  };
}

