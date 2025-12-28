/**
 * Automatic Trading Executor
 * 
 * Executes trading strategies automatically, monitors positions,
 * and logs all transactions to CSV.
 */

import * as exchange from '../../servers/crypto-exchange/index.js';
import { combinedSignal, type TradingSignal } from './signals.js';
import { evaluateSignal, type StrategyConfig, type TradeDecision } from './strategies.js';
import { TransactionLogger, type Transaction } from './logger.js';
import { logger } from '../utils/logger.js';

export interface ExecutorConfig {
  /** Symbols to trade */
  symbols: string[];
  /** Strategy configuration */
  strategy: Partial<StrategyConfig>;
  /** Trading interval in milliseconds */
  interval: number;
  /** Enable paper trading (no real orders) */
  paperTrading: boolean;
  /** Maximum concurrent positions */
  maxPositions: number;
  /** Path to transaction log CSV */
  logPath: string;
  /** Enable Slack notifications */
  slackNotifications: boolean;
  /** Slack channel for notifications */
  slackChannel?: string;
}

export interface Position {
  symbol: string;
  side: 'long' | 'short';
  entryPrice: number;
  quantity: number;
  stopLoss: number;
  takeProfit: number;
  entryTime: number;
  orderId: string;
  unrealizedPnL: number;
  unrealizedPnLPercent: number;
}

export interface ExecutorState {
  running: boolean;
  positions: Map<string, Position>;
  totalTrades: number;
  winningTrades: number;
  losingTrades: number;
  totalPnL: number;
  startTime: number;
}

const DEFAULT_EXECUTOR_CONFIG: ExecutorConfig = {
  symbols: ['BTC/USDT', 'ETH/USDT'],
  strategy: {},
  interval: 60000, // 1 minute
  paperTrading: true,
  maxPositions: 3,
  logPath: 'workspace/transactions.csv',
  slackNotifications: false,
};

export class TradingExecutor {
  private config: ExecutorConfig;
  private state: ExecutorState;
  private logger: TransactionLogger;
  private intervalId: ReturnType<typeof setInterval> | null = null;
  
  constructor(config: Partial<ExecutorConfig> = {}) {
    this.config = { ...DEFAULT_EXECUTOR_CONFIG, ...config };
    this.state = {
      running: false,
      positions: new Map(),
      totalTrades: 0,
      winningTrades: 0,
      losingTrades: 0,
      totalPnL: 0,
      startTime: Date.now(),
    };
    this.logger = new TransactionLogger(this.config.logPath);
  }
  
  /**
   * Start the automatic trading executor
   */
  async start(): Promise<void> {
    if (this.state.running) {
      logger.warn('Executor already running');
      return;
    }
    
    logger.info('Starting Trading Executor', {
      symbols: this.config.symbols,
      interval: this.config.interval,
      paperTrading: this.config.paperTrading,
    });
    
    this.state.running = true;
    this.state.startTime = Date.now();
    
    // Initialize CSV logger
    await this.logger.initialize();
    
    // Run immediately once
    await this.executeCycle();
    
    // Then run on interval
    this.intervalId = setInterval(() => {
      this.executeCycle().catch(err => {
        logger.error('Error in trading cycle', { error: err.message });
      });
    }, this.config.interval);
  }
  
  /**
   * Stop the automatic trading executor
   */
  async stop(): Promise<void> {
    if (!this.state.running) {
      return;
    }
    
    logger.info('Stopping Trading Executor');
    
    this.state.running = false;
    
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
    
    // Log summary
    await this.logSummary();
  }
  
  /**
   * Execute one trading cycle
   */
  private async executeCycle(): Promise<void> {
    for (const symbol of this.config.symbols) {
      try {
        await this.analyzeAndTrade(symbol);
      } catch (error) {
        logger.error(`Error trading ${symbol}`, { 
          error: error instanceof Error ? error.message : 'Unknown error' 
        });
      }
    }
    
    // Update existing positions
    await this.updatePositions();
  }
  
  /**
   * Analyze a symbol and execute trades if conditions are met
   */
  private async analyzeAndTrade(symbol: string): Promise<void> {
    // Get market data
    const { klines } = await exchange.getKlines({
      symbol,
      interval: '1h',
      limit: 100,
    });
    
    // Generate signal
    const signal = combinedSignal(klines);
    
    // Evaluate signal with strategy
    const decision = evaluateSignal(signal, {
      ...this.config.strategy,
      symbol,
    });
    
    logger.debug(`Signal for ${symbol}`, {
      type: signal.type,
      strength: signal.strength,
      confidence: signal.confidence,
      shouldTrade: decision.shouldTrade,
    });
    
    // Check if we should trade
    if (!decision.shouldTrade) {
      return;
    }
    
    // Check position limits
    if (this.state.positions.size >= this.config.maxPositions && 
        decision.action === 'buy') {
      logger.info(`Max positions reached (${this.config.maxPositions}), skipping buy`);
      return;
    }
    
    // Check if we already have a position in this symbol
    const existingPosition = this.state.positions.get(symbol);
    
    if (decision.action === 'buy' && !existingPosition) {
      await this.openPosition(symbol, decision);
    } else if (decision.action === 'sell' && existingPosition) {
      await this.closePosition(symbol, signal.price, 'Signal triggered sell');
    }
  }
  
  /**
   * Open a new position
   */
  private async openPosition(symbol: string, decision: TradeDecision): Promise<void> {
    if (!decision.position) {
      return;
    }
    
    const { ticker } = await exchange.getPrice({ symbol });
    const quantity = decision.position.adjustedSize / ticker.price;
    
    logger.info(`Opening ${decision.action.toUpperCase()} position`, {
      symbol,
      quantity,
      price: ticker.price,
      stopLoss: decision.position.stopLoss,
      takeProfit: decision.position.takeProfit,
    });
    
    let orderId = `PAPER_${Date.now()}`;
    
    if (!this.config.paperTrading) {
      const order = await exchange.placeOrder({
        symbol,
        side: 'buy',
        type: 'market',
        quantity,
      });
      orderId = order.orderId;
    }
    
    const position: Position = {
      symbol,
      side: 'long',
      entryPrice: ticker.price,
      quantity,
      stopLoss: decision.position.stopLoss,
      takeProfit: decision.position.takeProfit,
      entryTime: Date.now(),
      orderId,
      unrealizedPnL: 0,
      unrealizedPnLPercent: 0,
    };
    
    this.state.positions.set(symbol, position);
    this.state.totalTrades++;
    
    // Log transaction
    await this.logger.logTransaction({
      timestamp: new Date().toISOString(),
      symbol,
      action: 'BUY',
      price: ticker.price,
      quantity,
      value: ticker.price * quantity,
      fee: ticker.price * quantity * 0.001, // 0.1% fee assumption
      orderId,
      status: 'FILLED',
      signalType: decision.signal.type,
      signalStrength: decision.signal.strength,
      signalConfidence: decision.signal.confidence,
      reason: decision.reason,
      stopLoss: decision.position.stopLoss,
      takeProfit: decision.position.takeProfit,
      pnl: 0,
      pnlPercent: 0,
      portfolioValue: await this.getPortfolioValue(),
    });
  }
  
  /**
   * Close an existing position
   */
  private async closePosition(
    symbol: string,
    currentPrice: number,
    reason: string
  ): Promise<void> {
    const position = this.state.positions.get(symbol);
    if (!position) {
      return;
    }
    
    const pnl = (currentPrice - position.entryPrice) * position.quantity;
    const pnlPercent = ((currentPrice - position.entryPrice) / position.entryPrice) * 100;
    
    logger.info(`Closing position`, {
      symbol,
      entryPrice: position.entryPrice,
      exitPrice: currentPrice,
      pnl,
      pnlPercent: `${pnlPercent.toFixed(2)}%`,
      reason,
    });
    
    let orderId = `PAPER_${Date.now()}`;
    
    if (!this.config.paperTrading) {
      const order = await exchange.placeOrder({
        symbol,
        side: 'sell',
        type: 'market',
        quantity: position.quantity,
      });
      orderId = order.orderId;
    }
    
    // Update stats
    this.state.totalPnL += pnl;
    if (pnl > 0) {
      this.state.winningTrades++;
    } else {
      this.state.losingTrades++;
    }
    
    // Log transaction
    await this.logger.logTransaction({
      timestamp: new Date().toISOString(),
      symbol,
      action: 'SELL',
      price: currentPrice,
      quantity: position.quantity,
      value: currentPrice * position.quantity,
      fee: currentPrice * position.quantity * 0.001,
      orderId,
      status: 'FILLED',
      signalType: 'sell',
      signalStrength: 'moderate',
      signalConfidence: 0.7,
      reason,
      stopLoss: position.stopLoss,
      takeProfit: position.takeProfit,
      pnl,
      pnlPercent,
      portfolioValue: await this.getPortfolioValue(),
    });
    
    this.state.positions.delete(symbol);
  }
  
  /**
   * Update all positions with current prices
   */
  private async updatePositions(): Promise<void> {
    for (const [symbol, position] of this.state.positions) {
      try {
        const { ticker } = await exchange.getPrice({ symbol });
        
        // Update unrealized PnL
        position.unrealizedPnL = (ticker.price - position.entryPrice) * position.quantity;
        position.unrealizedPnLPercent = 
          ((ticker.price - position.entryPrice) / position.entryPrice) * 100;
        
        // Check stop loss
        if (ticker.price <= position.stopLoss) {
          await this.closePosition(symbol, ticker.price, 'Stop loss triggered');
        }
        // Check take profit
        else if (ticker.price >= position.takeProfit) {
          await this.closePosition(symbol, ticker.price, 'Take profit triggered');
        }
      } catch (error) {
        logger.error(`Error updating position for ${symbol}`, {
          error: error instanceof Error ? error.message : 'Unknown error',
        });
      }
    }
  }
  
  /**
   * Get current portfolio value
   */
  private async getPortfolioValue(): Promise<number> {
    try {
      const { totalUsdValue } = await exchange.getBalance({});
      return totalUsdValue;
    } catch {
      return 0;
    }
  }
  
  /**
   * Log trading summary
   */
  private async logSummary(): Promise<void> {
    const duration = Date.now() - this.state.startTime;
    const winRate = this.state.totalTrades > 0
      ? (this.state.winningTrades / this.state.totalTrades) * 100
      : 0;
    
    const summary = {
      duration: `${(duration / 3600000).toFixed(2)} hours`,
      totalTrades: this.state.totalTrades,
      winningTrades: this.state.winningTrades,
      losingTrades: this.state.losingTrades,
      winRate: `${winRate.toFixed(1)}%`,
      totalPnL: `$${this.state.totalPnL.toFixed(2)}`,
      openPositions: this.state.positions.size,
    };
    
    logger.info('Trading Session Summary', summary);
    
    // Log to CSV as summary row
    await this.logger.logSummary(summary);
  }
  
  /**
   * Get current executor state
   */
  getState(): ExecutorState {
    return { ...this.state };
  }
  
  /**
   * Get all open positions
   */
  getPositions(): Position[] {
    return Array.from(this.state.positions.values());
  }
}

/**
 * Create and start a trading executor
 */
export async function startAutoTrading(
  config: Partial<ExecutorConfig> = {}
): Promise<TradingExecutor> {
  const executor = new TradingExecutor(config);
  await executor.start();
  return executor;
}

