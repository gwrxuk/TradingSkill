/**
 * Cryptocurrency Auto-Trading Runner
 * 
 * Main entry point for running the automatic trading system.
 * Configures and starts the trading executor with the specified settings.
 * 
 * Usage:
 *   npx tsx src/run-trading.ts
 * 
 * Or with Docker:
 *   docker-compose run mcp-executor npm run trade
 */

import dotenv from 'dotenv';
import { logger } from './utils/logger.js';
import { startAutoTrading, type ExecutorConfig } from './trading/executor.js';
import { registerServer } from './client.js';
import { z } from 'zod';

// Load environment variables
dotenv.config();

// Trading configuration from environment
const config: Partial<ExecutorConfig> = {
  symbols: (process.env.TRADING_SYMBOLS || 'BTC/USDT,ETH/USDT').split(','),
  interval: parseInt(process.env.TRADING_INTERVAL || '60000'),
  paperTrading: process.env.PAPER_TRADING !== 'false',
  maxPositions: parseInt(process.env.MAX_POSITIONS || '3'),
  logPath: process.env.TRANSACTION_LOG_PATH || 'workspace/transactions.csv',
  strategy: {
    basePositionSize: parseFloat(process.env.BASE_POSITION_SIZE || '100'),
    maxPositionSize: parseFloat(process.env.MAX_POSITION_SIZE || '1000'),
    riskPerTrade: parseFloat(process.env.RISK_PER_TRADE || '0.02'),
    minConfidence: parseFloat(process.env.MIN_CONFIDENCE || '0.6'),
    minStrength: (process.env.MIN_STRENGTH as 'weak' | 'moderate' | 'strong') || 'moderate',
    stopLossPercent: parseFloat(process.env.STOP_LOSS_PERCENT || '0.02'),
    takeProfitPercent: parseFloat(process.env.TAKE_PROFIT_PERCENT || '0.04'),
    trailingStop: process.env.TRAILING_STOP === 'true',
    trailingStopPercent: parseFloat(process.env.TRAILING_STOP_PERCENT || '0.015'),
  },
};

// Register MCP servers
function registerMCPServers(): void {
  // Register Crypto Exchange server
  registerServer('crypto_exchange', [
    {
      name: 'get_price',
      description: 'Gets current price for a trading pair',
      inputSchema: z.object({
        symbol: z.string(),
        exchange: z.string().optional(),
      }),
    },
    {
      name: 'get_order_book',
      description: 'Gets order book for a trading pair',
      inputSchema: z.object({
        symbol: z.string(),
        limit: z.number().optional(),
        exchange: z.string().optional(),
      }),
    },
    {
      name: 'get_balance',
      description: 'Gets account balances',
      inputSchema: z.object({
        asset: z.string().optional(),
        exchange: z.string().optional(),
      }),
    },
    {
      name: 'place_order',
      description: 'Places a trading order',
      inputSchema: z.object({
        symbol: z.string(),
        side: z.enum(['buy', 'sell']),
        type: z.enum(['market', 'limit', 'stop_loss', 'take_profit']),
        quantity: z.number(),
        price: z.number().optional(),
        stopPrice: z.number().optional(),
        exchange: z.string().optional(),
      }),
    },
    {
      name: 'cancel_order',
      description: 'Cancels an open order',
      inputSchema: z.object({
        symbol: z.string(),
        orderId: z.string(),
        exchange: z.string().optional(),
      }),
    },
    {
      name: 'get_open_orders',
      description: 'Gets all open orders',
      inputSchema: z.object({
        symbol: z.string().optional(),
        exchange: z.string().optional(),
      }),
    },
    {
      name: 'get_order_history',
      description: 'Gets order history',
      inputSchema: z.object({
        symbol: z.string().optional(),
        startTime: z.number().optional(),
        endTime: z.number().optional(),
        limit: z.number().optional(),
        exchange: z.string().optional(),
      }),
    },
    {
      name: 'get_klines',
      description: 'Gets candlestick data',
      inputSchema: z.object({
        symbol: z.string(),
        interval: z.enum(['1m', '5m', '15m', '30m', '1h', '4h', '1d', '1w']),
        limit: z.number().optional(),
        startTime: z.number().optional(),
        endTime: z.number().optional(),
        exchange: z.string().optional(),
      }),
    },
  ]);
}

// Main function
async function main(): Promise<void> {
  logger.info('╔═══════════════════════════════════════════════════════════╗');
  logger.info('║       MCP Cryptocurrency Auto-Trading System              ║');
  logger.info('╚═══════════════════════════════════════════════════════════╝');
  logger.info('');
  
  // Display configuration
  logger.info('Configuration:', {
    symbols: config.symbols,
    interval: `${(config.interval || 60000) / 1000}s`,
    paperTrading: config.paperTrading,
    maxPositions: config.maxPositions,
    logPath: config.logPath,
  });
  
  if (config.paperTrading) {
    logger.warn('⚠️  PAPER TRADING MODE - No real orders will be placed');
  } else {
    logger.warn('🔴 LIVE TRADING MODE - Real orders will be placed!');
  }
  
  logger.info('');
  
  // Register MCP servers
  registerMCPServers();
  
  // Start trading
  const executor = await startAutoTrading(config);
  
  logger.info('Trading executor started. Press Ctrl+C to stop.');
  
  // Handle graceful shutdown
  const shutdown = async (): Promise<void> => {
    logger.info('');
    logger.info('Shutting down trading executor...');
    await executor.stop();
    
    // Print final statistics
    const state = executor.getState();
    logger.info('');
    logger.info('═══════════════════════════════════════════════════════════');
    logger.info('                    TRADING SESSION SUMMARY                 ');
    logger.info('═══════════════════════════════════════════════════════════');
    logger.info(`Total Trades:    ${state.totalTrades}`);
    logger.info(`Winning Trades:  ${state.winningTrades}`);
    logger.info(`Losing Trades:   ${state.losingTrades}`);
    logger.info(`Win Rate:        ${state.totalTrades > 0 ? ((state.winningTrades / state.totalTrades) * 100).toFixed(1) : 0}%`);
    logger.info(`Total PnL:       $${state.totalPnL.toFixed(2)}`);
    logger.info('═══════════════════════════════════════════════════════════');
    logger.info(`Transaction log saved to: ${config.logPath}`);
    
    process.exit(0);
  };
  
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

// Run the trading system
main().catch((error) => {
  logger.error('Fatal error in trading system', { error: error.message });
  process.exit(1);
});

