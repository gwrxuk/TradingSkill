/**
 * MCP Client - Core functionality for calling MCP tools
 * 
 * This module provides the foundation for code-based MCP interactions,
 * enabling agents to call tools programmatically rather than through
 * direct tool-call syntax.
 */

import { EventEmitter } from 'events';
import { z } from 'zod';
import { logger } from './utils/logger.js';
import { tokenize, detokenize } from './utils/tokenizer.js';

// Types for MCP tool calls
export interface MCPToolCall<T = unknown> {
  server: string;
  tool: string;
  input: Record<string, unknown>;
  result?: T;
  error?: Error;
  duration?: number;
}

export interface MCPClientConfig {
  /** Enable PII tokenization for privacy-preserving operations */
  enableTokenization?: boolean;
  /** Timeout for tool calls in milliseconds */
  timeout?: number;
  /** Enable request/response logging */
  verbose?: boolean;
  /** Redis connection string for caching */
  redisUrl?: string;
}

// Global registry of MCP server connections
const serverConnections = new Map<string, MCPServerConnection>();

// Event emitter for tool call monitoring
export const mcpEvents = new EventEmitter();

interface MCPServerConnection {
  name: string;
  connected: boolean;
  tools: Map<string, MCPToolDefinition>;
}

interface MCPToolDefinition {
  name: string;
  description: string;
  inputSchema: z.ZodType<unknown>;
}

// Default configuration
let clientConfig: MCPClientConfig = {
  enableTokenization: false,
  timeout: 30000,
  verbose: false,
};

/**
 * Configure the MCP client
 */
export function configureMCPClient(config: Partial<MCPClientConfig>): void {
  clientConfig = { ...clientConfig, ...config };
  logger.info('MCP client configured', { config: clientConfig });
}

/**
 * Register an MCP server connection
 */
export function registerServer(name: string, tools: MCPToolDefinition[]): void {
  const toolMap = new Map<string, MCPToolDefinition>();
  tools.forEach(tool => toolMap.set(tool.name, tool));
  
  serverConnections.set(name, {
    name,
    connected: true,
    tools: toolMap,
  });
  
  logger.info(`Registered MCP server: ${name}`, { toolCount: tools.length });
}

/**
 * Call an MCP tool and return the result
 * 
 * This is the core function that agents use to interact with MCP servers.
 * It handles tokenization, logging, and error handling.
 * 
 * @param toolName - The fully qualified tool name (server__tool)
 * @param input - The input parameters for the tool
 * @returns The tool result
 */
export async function callMCPTool<T>(
  toolName: string,
  input: object
): Promise<T> {
  const startTime = Date.now();
  
  // Parse tool name
  const [serverName, tool] = toolName.split('__');
  if (!serverName || !tool) {
    throw new Error(`Invalid tool name format: ${toolName}. Expected format: server__tool`);
  }
  
  // Get server connection
  const server = serverConnections.get(serverName);
  if (!server) {
    throw new Error(`MCP server not found: ${serverName}`);
  }
  
  // Tokenize input if enabled
  const processedInput = clientConfig.enableTokenization 
    ? tokenize(input as Record<string, unknown>) 
    : input as Record<string, unknown>;
  
  const toolCall: MCPToolCall<T> = {
    server: serverName,
    tool,
    input: processedInput,
  };
  
  mcpEvents.emit('toolCallStart', toolCall);
  
  try {
    if (clientConfig.verbose) {
      logger.debug(`Calling MCP tool: ${toolName}`, { input: processedInput });
    }
    
    // Simulate MCP tool call - in production, this would use the MCP SDK
    // to actually communicate with the MCP server
    const result = await executeToolCall<T>(serverName, tool, processedInput);
    
    // Detokenize result if tokenization is enabled
    const processedResult = clientConfig.enableTokenization
      ? detokenize(result) as T
      : result;
    
    toolCall.result = processedResult;
    toolCall.duration = Date.now() - startTime;
    
    mcpEvents.emit('toolCallComplete', toolCall);
    
    if (clientConfig.verbose) {
      logger.debug(`MCP tool completed: ${toolName}`, { 
        duration: toolCall.duration,
        resultType: typeof result 
      });
    }
    
    return processedResult;
  } catch (error) {
    toolCall.error = error instanceof Error ? error : new Error(String(error));
    toolCall.duration = Date.now() - startTime;
    
    mcpEvents.emit('toolCallError', toolCall);
    
    logger.error(`MCP tool failed: ${toolName}`, { 
      error: toolCall.error.message,
      duration: toolCall.duration 
    });
    
    throw toolCall.error;
  }
}

/**
 * Execute the actual MCP tool call
 * 
 * In a production environment, this would use the MCP SDK to communicate
 * with the actual MCP server. For this demo, we simulate responses.
 */
async function executeToolCall<T>(
  serverName: string,
  toolName: string,
  input: Record<string, unknown>
): Promise<T> {
  // Simulate network latency
  await new Promise(resolve => setTimeout(resolve, 100));
  
  // This is where the actual MCP protocol communication would happen
  // For demonstration, we return mock data based on the server and tool
  
  const mockResponses: Record<string, Record<string, unknown>> = {
    google_drive: {
      get_document: {
        content: `Document content for ${input.documentId}`,
        title: 'Sample Document',
        mimeType: 'text/plain',
        modifiedTime: new Date().toISOString(),
      },
      get_sheet: {
        rows: [
          { id: '1', status: 'pending', value: 100 },
          { id: '2', status: 'completed', value: 200 },
          { id: '3', status: 'pending', value: 150 },
        ],
        sheetTitle: 'Sample Sheet',
      },
      list_files: {
        files: [
          { id: 'doc1', name: 'Report.docx', type: 'document' },
          { id: 'sheet1', name: 'Data.xlsx', type: 'spreadsheet' },
        ],
      },
    },
    salesforce: {
      update_record: {
        success: true,
        id: input.recordId,
        updatedFields: Object.keys(input.data || {}),
      },
      query: {
        records: [
          { Id: '00Q001', Name: 'Acme Corp', Status: 'Active' },
          { Id: '00Q002', Name: 'Tech Inc', Status: 'Pending' },
        ],
        totalSize: 2,
      },
      create_record: {
        success: true,
        id: `00Q${Date.now()}`,
      },
    },
    slack: {
      get_channel_history: {
        messages: [
          { text: 'Hello team!', user: 'U123', ts: '1234567890.123' },
          { text: 'deployment complete', user: 'U456', ts: '1234567891.456' },
        ],
      },
      post_message: {
        ok: true,
        ts: Date.now().toString(),
      },
    },
    crypto_exchange: {
      get_price: generateCryptoPriceMock(input.symbol as string),
      get_order_book: generateOrderBookMock(input.symbol as string),
      get_balance: {
        balances: [
          { asset: 'BTC', free: 1.5, locked: 0.1, total: 1.6, usdValue: 68000 },
          { asset: 'ETH', free: 10.0, locked: 0.5, total: 10.5, usdValue: 26250 },
          { asset: 'USDT', free: 50000, locked: 5000, total: 55000, usdValue: 55000 },
        ],
        totalUsdValue: 149250,
        timestamp: Date.now(),
      },
      place_order: {
        success: true,
        orderId: `ORD${Date.now()}`,
        clientOrderId: `CLI${Date.now()}`,
        status: input.type === 'market' ? 'filled' : 'new',
        symbol: input.symbol,
        side: input.side,
        type: input.type,
        quantity: input.quantity,
        filledQuantity: input.type === 'market' ? input.quantity : 0,
        avgPrice: input.type === 'market' ? generateRandomPrice(input.symbol as string) : 0,
        timestamp: Date.now(),
      },
      cancel_order: {
        success: true,
        orderId: input.orderId,
        status: 'cancelled',
        timestamp: Date.now(),
      },
      get_open_orders: {
        orders: [
          {
            orderId: 'ORD001',
            clientOrderId: 'CLI001',
            symbol: 'BTC/USDT',
            side: 'sell',
            type: 'limit',
            status: 'new',
            quantity: 0.1,
            filledQuantity: 0,
            price: 45000,
            avgPrice: 0,
            timestamp: Date.now() - 3600000,
          },
        ],
      },
      get_order_history: {
        orders: generateOrderHistoryMock(),
      },
      get_klines: generateKlinesMock(input.symbol as string, input.interval as string, input.limit as number),
    },
  };
  
  // Helper functions for crypto mocks
  function generateRandomPrice(symbol: string): number {
    const basePrices: Record<string, number> = {
      'BTC/USDT': 42500,
      'ETH/USDT': 2500,
      'SOL/USDT': 95,
      'XRP/USDT': 0.62,
    };
    const base = basePrices[symbol] || 100;
    return base * (0.98 + Math.random() * 0.04);
  }
  
  function generateCryptoPriceMock(symbol: string): unknown {
    const price = generateRandomPrice(symbol);
    return {
      ticker: {
        symbol,
        price,
        change24h: (Math.random() - 0.5) * 10,
        high24h: price * 1.02,
        low24h: price * 0.98,
        volume24h: Math.random() * 1000000000,
        timestamp: Date.now(),
      },
    };
  }
  
  function generateOrderBookMock(symbol: string): unknown {
    const midPrice = generateRandomPrice(symbol);
    const bids = [];
    const asks = [];
    
    for (let i = 0; i < 10; i++) {
      bids.push({ price: midPrice * (1 - 0.001 * (i + 1)), quantity: Math.random() * 10 });
      asks.push({ price: midPrice * (1 + 0.001 * (i + 1)), quantity: Math.random() * 10 });
    }
    
    return { symbol, bids, asks, timestamp: Date.now() };
  }
  
  function generateOrderHistoryMock(): unknown[] {
    const orders = [];
    for (let i = 0; i < 10; i++) {
      orders.push({
        orderId: `ORD${Date.now() - i * 1000}`,
        clientOrderId: `CLI${Date.now() - i * 1000}`,
        symbol: 'BTC/USDT',
        side: Math.random() > 0.5 ? 'buy' : 'sell',
        type: 'market',
        status: 'filled',
        quantity: 0.01 + Math.random() * 0.1,
        filledQuantity: 0.01 + Math.random() * 0.1,
        price: 42000 + Math.random() * 1000,
        avgPrice: 42000 + Math.random() * 1000,
        timestamp: Date.now() - i * 3600000,
      });
    }
    return orders;
  }
  
  function generateKlinesMock(symbol: string, interval: string, limit: number = 100): unknown {
    const klines = [];
    const intervalMs: Record<string, number> = {
      '1m': 60000,
      '5m': 300000,
      '15m': 900000,
      '30m': 1800000,
      '1h': 3600000,
      '4h': 14400000,
      '1d': 86400000,
      '1w': 604800000,
    };
    
    let price = generateRandomPrice(symbol);
    const ms = intervalMs[interval] || 3600000;
    
    for (let i = limit - 1; i >= 0; i--) {
      const open = price;
      const change = (Math.random() - 0.5) * 0.02 * price;
      const close = price + change;
      const high = Math.max(open, close) * (1 + Math.random() * 0.01);
      const low = Math.min(open, close) * (1 - Math.random() * 0.01);
      
      klines.push({
        openTime: Date.now() - i * ms,
        open,
        high,
        low,
        close,
        volume: Math.random() * 1000,
        closeTime: Date.now() - i * ms + ms - 1,
        quoteVolume: Math.random() * 50000000,
        trades: Math.floor(Math.random() * 10000),
      });
      
      price = close;
    }
    
    return { symbol, interval, klines };
  }
  
  const serverMocks = mockResponses[serverName];
  if (serverMocks && toolName in serverMocks) {
    return serverMocks[toolName] as T;
  }
  
  // Default mock response
  return { success: true, tool: toolName, input } as T;
}

/**
 * List available MCP servers
 */
export function listServers(): string[] {
  return Array.from(serverConnections.keys());
}

/**
 * List tools available on a specific server
 */
export function listServerTools(serverName: string): string[] {
  const server = serverConnections.get(serverName);
  if (!server) {
    return [];
  }
  return Array.from(server.tools.keys());
}

/**
 * Get tool definition
 */
export function getToolDefinition(serverName: string, toolName: string): MCPToolDefinition | undefined {
  const server = serverConnections.get(serverName);
  return server?.tools.get(toolName);
}

// Export for use in server wrappers
export type { MCPToolDefinition };

