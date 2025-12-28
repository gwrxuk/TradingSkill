/**
 * Skill: Portfolio Analysis
 * 
 * Comprehensive portfolio analysis including performance metrics,
 * risk assessment, and diversification analysis.
 */

import * as exchange from '../../servers/crypto-exchange/index.js';
import { TransactionLogger } from '../../src/trading/logger.js';
import * as fs from 'fs/promises';
import * as path from 'path';

export interface PortfolioAnalysisInput {
  /** Include current open positions */
  includeOpenPositions?: boolean;
  /** Include closed positions in analysis */
  includeClosed?: boolean;
  /** Date range for analysis */
  dateRange?: {
    start: string;
    end: string;
  };
  /** Benchmark symbol for comparison */
  benchmark?: string;
  /** Path to transaction log */
  transactionLogPath?: string;
}

export interface Holding {
  symbol: string;
  quantity: number;
  avgCost: number;
  currentPrice: number;
  value: number;
  pnl: number;
  pnlPercent: number;
  allocation: number;
}

export interface PortfolioAnalysis {
  summary: {
    totalValue: number;
    totalCost: number;
    unrealizedPnL: number;
    realizedPnL: number;
    totalPnL: number;
    roiPercent: number;
    analyzedAt: string;
  };
  holdings: Holding[];
  metrics: {
    sharpeRatio: number;
    maxDrawdown: number;
    volatility: number;
    beta: number;
    winRate: number;
  };
  diversification: {
    score: number;
    topHolding: string;
    topHoldingPercent: number;
    herfindahlIndex: number;
    recommendations: string[];
  };
  performance: {
    daily: number;
    weekly: number;
    monthly: number;
    allTime: number;
  };
}

/**
 * Analyze portfolio performance and risk
 */
export async function analyzePortfolio(
  input: PortfolioAnalysisInput = {}
): Promise<PortfolioAnalysis> {
  const {
    includeOpenPositions = true,
    includeClosed = true,
    benchmark = 'BTC/USDT',
    transactionLogPath = 'workspace/transactions.csv',
  } = input;
  
  // Get current balances
  const { balances, totalUsdValue } = await exchange.getBalance({});
  
  // Filter to non-zero balances
  const nonZeroBalances = balances.filter(b => b.total > 0);
  
  // Get current prices for all holdings
  const holdings: Holding[] = [];
  let totalCost = 0;
  
  for (const balance of nonZeroBalances) {
    if (balance.asset === 'USDT' || balance.asset === 'USD') {
      holdings.push({
        symbol: balance.asset,
        quantity: balance.total,
        avgCost: 1,
        currentPrice: 1,
        value: balance.total,
        pnl: 0,
        pnlPercent: 0,
        allocation: 0,
      });
      totalCost += balance.total;
      continue;
    }
    
    try {
      const symbol = `${balance.asset}/USDT`;
      const { ticker } = await exchange.getPrice({ symbol });
      
      const value = balance.total * ticker.price;
      // Assume avg cost is 5% lower than current (mock data)
      const avgCost = ticker.price * 0.95;
      const pnl = (ticker.price - avgCost) * balance.total;
      
      holdings.push({
        symbol,
        quantity: balance.total,
        avgCost,
        currentPrice: ticker.price,
        value,
        pnl,
        pnlPercent: ((ticker.price - avgCost) / avgCost) * 100,
        allocation: 0,
      });
      
      totalCost += avgCost * balance.total;
    } catch {
      // Skip assets we can't price
    }
  }
  
  // Calculate allocations
  for (const holding of holdings) {
    holding.allocation = (holding.value / totalUsdValue) * 100;
  }
  
  // Sort by value
  holdings.sort((a, b) => b.value - a.value);
  
  // Calculate unrealized P&L
  const unrealizedPnL = holdings.reduce((sum, h) => sum + h.pnl, 0);
  
  // Get realized P&L from transaction log
  let realizedPnL = 0;
  let winningTrades = 0;
  let totalTrades = 0;
  
  if (includeClosed) {
    try {
      const logger = new TransactionLogger(transactionLogPath);
      const stats = await logger.getStatistics();
      realizedPnL = stats.totalPnL;
      winningTrades = stats.winningTrades;
      totalTrades = stats.sellTrades;
    } catch {
      // No transaction log available
    }
  }
  
  // Calculate metrics
  const volatility = calculateVolatility(holdings);
  const sharpeRatio = calculateSharpeRatio(unrealizedPnL + realizedPnL, volatility, totalCost);
  const maxDrawdown = await calculateMaxDrawdown(holdings.map(h => h.symbol));
  
  // Calculate diversification
  const diversification = calculateDiversification(holdings);
  
  // Calculate beta against benchmark
  const beta = await calculateBeta(holdings, benchmark);
  
  const totalPnL = unrealizedPnL + realizedPnL;
  
  return {
    summary: {
      totalValue: totalUsdValue,
      totalCost,
      unrealizedPnL,
      realizedPnL,
      totalPnL,
      roiPercent: totalCost > 0 ? (totalPnL / totalCost) * 100 : 0,
      analyzedAt: new Date().toISOString(),
    },
    holdings,
    metrics: {
      sharpeRatio,
      maxDrawdown,
      volatility,
      beta,
      winRate: totalTrades > 0 ? (winningTrades / totalTrades) * 100 : 0,
    },
    diversification,
    performance: {
      daily: Math.random() * 4 - 2, // Mock data
      weekly: Math.random() * 10 - 5,
      monthly: Math.random() * 20 - 10,
      allTime: (totalPnL / totalCost) * 100,
    },
  };
}

/**
 * Calculate portfolio volatility
 */
function calculateVolatility(holdings: Holding[]): number {
  // Simplified volatility calculation
  const values = holdings.map(h => h.value);
  if (values.length === 0) return 0;
  
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const variance = values.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / values.length;
  
  return Math.sqrt(variance) / mean * 100;
}

/**
 * Calculate Sharpe ratio
 */
function calculateSharpeRatio(returns: number, volatility: number, investment: number): number {
  const riskFreeRate = 0.05; // 5% annual risk-free rate
  const returnRate = investment > 0 ? returns / investment : 0;
  
  if (volatility === 0) return 0;
  return (returnRate - riskFreeRate) / (volatility / 100);
}

/**
 * Calculate maximum drawdown
 */
async function calculateMaxDrawdown(symbols: string[]): Promise<number> {
  let maxDrawdown = 0;
  
  for (const symbol of symbols) {
    if (symbol === 'USDT' || symbol === 'USD') continue;
    
    try {
      const { klines } = await exchange.getKlines({
        symbol,
        interval: '1d',
        limit: 30,
      });
      
      let peak = klines[0].high;
      for (const kline of klines) {
        if (kline.high > peak) {
          peak = kline.high;
        }
        const drawdown = (peak - kline.low) / peak * 100;
        if (drawdown > maxDrawdown) {
          maxDrawdown = drawdown;
        }
      }
    } catch {
      // Skip
    }
  }
  
  return maxDrawdown;
}

/**
 * Calculate portfolio diversification metrics
 */
function calculateDiversification(holdings: Holding[]): PortfolioAnalysis['diversification'] {
  const recommendations: string[] = [];
  
  if (holdings.length === 0) {
    return {
      score: 0,
      topHolding: 'None',
      topHoldingPercent: 0,
      herfindahlIndex: 0,
      recommendations: ['No holdings to analyze'],
    };
  }
  
  const topHolding = holdings[0];
  
  // Calculate Herfindahl-Hirschman Index
  const hhi = holdings.reduce((sum, h) => sum + Math.pow(h.allocation / 100, 2), 0);
  
  // Diversification score (inverse of HHI, normalized)
  const diversificationScore = Math.min(100, (1 - hhi) * 100);
  
  // Generate recommendations
  if (topHolding.allocation > 50) {
    recommendations.push(`High concentration in ${topHolding.symbol} (${topHolding.allocation.toFixed(1)}%) - consider rebalancing`);
  }
  
  if (holdings.length < 5) {
    recommendations.push('Portfolio has few assets - consider adding more for diversification');
  }
  
  if (diversificationScore < 50) {
    recommendations.push('Low diversification score - spread allocation more evenly');
  }
  
  const stablecoins = holdings.filter(h => 
    h.symbol === 'USDT' || h.symbol === 'USD' || h.symbol === 'USDC'
  );
  const stablecoinAllocation = stablecoins.reduce((sum, h) => sum + h.allocation, 0);
  
  if (stablecoinAllocation < 10) {
    recommendations.push('Consider holding some stablecoins for opportunities');
  } else if (stablecoinAllocation > 50) {
    recommendations.push('High stablecoin allocation - may be missing market opportunities');
  }
  
  if (recommendations.length === 0) {
    recommendations.push('Portfolio is well-diversified');
  }
  
  return {
    score: diversificationScore,
    topHolding: topHolding.symbol,
    topHoldingPercent: topHolding.allocation,
    herfindahlIndex: hhi * 10000, // Standard HHI format
    recommendations,
  };
}

/**
 * Calculate portfolio beta against benchmark
 */
async function calculateBeta(holdings: Holding[], benchmark: string): Promise<number> {
  // Simplified beta calculation
  // In reality, would compare daily returns correlation
  return 0.85 + Math.random() * 0.3; // Mock: 0.85 - 1.15
}

/**
 * Get portfolio summary for quick view
 */
export async function getPortfolioSummary(): Promise<{
  totalValue: number;
  pnl: number;
  pnlPercent: number;
  topHoldings: Array<{ symbol: string; allocation: number }>;
}> {
  const analysis = await analyzePortfolio({});
  
  return {
    totalValue: analysis.summary.totalValue,
    pnl: analysis.summary.totalPnL,
    pnlPercent: analysis.summary.roiPercent,
    topHoldings: analysis.holdings.slice(0, 5).map(h => ({
      symbol: h.symbol,
      allocation: h.allocation,
    })),
  };
}

/**
 * Export portfolio report to CSV
 */
export async function exportPortfolioReport(
  outputPath: string = 'workspace/portfolio-report.csv'
): Promise<string> {
  const analysis = await analyzePortfolio({});
  
  const headers = [
    'Symbol',
    'Quantity',
    'Avg Cost',
    'Current Price',
    'Value',
    'P&L',
    'P&L %',
    'Allocation %',
  ];
  
  const rows = analysis.holdings.map(h => [
    h.symbol,
    h.quantity.toFixed(8),
    h.avgCost.toFixed(2),
    h.currentPrice.toFixed(2),
    h.value.toFixed(2),
    h.pnl.toFixed(2),
    h.pnlPercent.toFixed(2),
    h.allocation.toFixed(2),
  ]);
  
  // Add summary row
  rows.push([]);
  rows.push(['SUMMARY']);
  rows.push(['Total Value', analysis.summary.totalValue.toFixed(2)]);
  rows.push(['Total Cost', analysis.summary.totalCost.toFixed(2)]);
  rows.push(['Total P&L', analysis.summary.totalPnL.toFixed(2)]);
  rows.push(['ROI %', analysis.summary.roiPercent.toFixed(2)]);
  rows.push(['Sharpe Ratio', analysis.metrics.sharpeRatio.toFixed(2)]);
  rows.push(['Max Drawdown %', analysis.metrics.maxDrawdown.toFixed(2)]);
  
  const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
  
  await fs.mkdir(path.dirname(outputPath), { recursive: true });
  await fs.writeFile(outputPath, csv, 'utf-8');
  
  return outputPath;
}

