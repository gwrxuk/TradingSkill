/**
 * MCP Code Executor - Main Entry Point
 * 
 * This module initializes the MCP code execution environment,
 * registers available MCP servers, and provides the runtime
 * for executing agent-generated code.
 */

import dotenv from 'dotenv';
import { logger } from './utils/logger.js';
import { configureMCPClient, registerServer } from './client.js';
import { z } from 'zod';

// Load environment variables
dotenv.config();

// Initialize the MCP client
async function initialize(): Promise<void> {
  logger.info('Initializing MCP Code Executor...');
  
  // Configure client
  configureMCPClient({
    enableTokenization: process.env.ENABLE_TOKENIZATION === 'true',
    timeout: parseInt(process.env.MCP_TIMEOUT || '30000'),
    verbose: process.env.VERBOSE === 'true',
  });
  
  // Register MCP servers
  registerMCPServers();
  
  logger.info('MCP Code Executor initialized successfully');
  logger.info('Available servers: google_drive, salesforce, slack, crypto_exchange');
  logger.info('Ready to execute agent code');
}

/**
 * Register all available MCP servers
 */
function registerMCPServers(): void {
  // Register Google Drive server
  registerServer('google_drive', [
    {
      name: 'get_document',
      description: 'Retrieves a document from Google Drive',
      inputSchema: z.object({
        documentId: z.string().describe('The ID of the document to retrieve'),
        fields: z.string().optional().describe('Specific fields to return'),
      }),
    },
    {
      name: 'get_sheet',
      description: 'Retrieves a spreadsheet from Google Drive',
      inputSchema: z.object({
        sheetId: z.string().describe('The ID of the spreadsheet'),
        range: z.string().optional().describe('Cell range to retrieve'),
      }),
    },
    {
      name: 'list_files',
      description: 'Lists files in Google Drive',
      inputSchema: z.object({
        folderId: z.string().optional().describe('Folder ID to list'),
        query: z.string().optional().describe('Search query'),
      }),
    },
  ]);
  
  // Register Salesforce server
  registerServer('salesforce', [
    {
      name: 'update_record',
      description: 'Updates a record in Salesforce',
      inputSchema: z.object({
        objectType: z.string().describe('Type of Salesforce object'),
        recordId: z.string().describe('The ID of the record to update'),
        data: z.record(z.unknown()).describe('Fields to update'),
      }),
    },
    {
      name: 'query',
      description: 'Executes a SOQL query',
      inputSchema: z.object({
        query: z.string().describe('SOQL query string'),
      }),
    },
    {
      name: 'create_record',
      description: 'Creates a new record in Salesforce',
      inputSchema: z.object({
        objectType: z.string().describe('Type of Salesforce object'),
        data: z.record(z.unknown()).describe('Record data'),
      }),
    },
  ]);
  
  // Register Slack server
  registerServer('slack', [
    {
      name: 'get_channel_history',
      description: 'Gets message history from a Slack channel',
      inputSchema: z.object({
        channel: z.string().describe('Channel ID'),
        limit: z.number().optional().describe('Number of messages to retrieve'),
      }),
    },
    {
      name: 'post_message',
      description: 'Posts a message to a Slack channel',
      inputSchema: z.object({
        channel: z.string().describe('Channel ID'),
        text: z.string().describe('Message text'),
      }),
    },
  ]);
  
  // Register Crypto Exchange server
  registerServer('crypto_exchange', [
    {
      name: 'get_price',
      description: 'Gets current price for a cryptocurrency trading pair',
      inputSchema: z.object({
        symbol: z.string().describe('Trading pair (e.g., BTC/USDT)'),
        exchange: z.string().optional().describe('Exchange name'),
      }),
    },
    {
      name: 'get_order_book',
      description: 'Gets order book (bids/asks) for a trading pair',
      inputSchema: z.object({
        symbol: z.string().describe('Trading pair'),
        limit: z.number().optional().describe('Number of levels'),
        exchange: z.string().optional(),
      }),
    },
    {
      name: 'get_balance',
      description: 'Gets account balances',
      inputSchema: z.object({
        asset: z.string().optional().describe('Specific asset'),
        exchange: z.string().optional(),
      }),
    },
    {
      name: 'place_order',
      description: 'Places a buy or sell order',
      inputSchema: z.object({
        symbol: z.string().describe('Trading pair'),
        side: z.enum(['buy', 'sell']).describe('Order side'),
        type: z.enum(['market', 'limit']).describe('Order type'),
        quantity: z.number().describe('Order quantity'),
        price: z.number().optional().describe('Limit price'),
        exchange: z.string().optional(),
      }),
    },
    {
      name: 'cancel_order',
      description: 'Cancels an open order',
      inputSchema: z.object({
        symbol: z.string().describe('Trading pair'),
        orderId: z.string().describe('Order ID'),
        exchange: z.string().optional(),
      }),
    },
    {
      name: 'get_open_orders',
      description: 'Gets all open orders',
      inputSchema: z.object({
        symbol: z.string().optional().describe('Filter by symbol'),
        exchange: z.string().optional(),
      }),
    },
    {
      name: 'get_order_history',
      description: 'Gets historical orders',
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
      description: 'Gets candlestick/OHLCV data for technical analysis',
      inputSchema: z.object({
        symbol: z.string().describe('Trading pair'),
        interval: z.enum(['1m', '5m', '15m', '30m', '1h', '4h', '1d', '1w']).describe('Candle interval'),
        limit: z.number().optional().describe('Number of candles'),
        startTime: z.number().optional(),
        endTime: z.number().optional(),
        exchange: z.string().optional(),
      }),
    },
  ]);
}

// Run initialization
initialize().catch((error) => {
  logger.error('Failed to initialize MCP Code Executor', { error: error.message });
  process.exit(1);
});

// Export for programmatic use
export { callMCPTool, configureMCPClient, listServers, listServerTools } from './client.js';
export { logger } from './utils/logger.js';

