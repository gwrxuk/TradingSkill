/**
 * Transaction Logger
 * 
 * Logs all trading transactions to a CSV file for record-keeping
 * and analysis.
 */

import * as fs from 'fs/promises';
import * as path from 'path';

export interface Transaction {
  timestamp: string;
  symbol: string;
  action: 'BUY' | 'SELL';
  price: number;
  quantity: number;
  value: number;
  fee: number;
  orderId: string;
  status: 'PENDING' | 'FILLED' | 'CANCELLED' | 'FAILED';
  signalType: string;
  signalStrength: string;
  signalConfidence: number;
  reason: string;
  stopLoss: number;
  takeProfit: number;
  pnl: number;
  pnlPercent: number;
  portfolioValue: number;
}

const CSV_HEADERS = [
  'Timestamp',
  'Symbol',
  'Action',
  'Price',
  'Quantity',
  'Value',
  'Fee',
  'Order ID',
  'Status',
  'Signal Type',
  'Signal Strength',
  'Signal Confidence',
  'Reason',
  'Stop Loss',
  'Take Profit',
  'PnL',
  'PnL %',
  'Portfolio Value',
];

export class TransactionLogger {
  private filePath: string;
  private initialized: boolean = false;
  
  constructor(filePath: string) {
    this.filePath = filePath;
  }
  
  /**
   * Initialize the CSV file with headers if it doesn't exist
   */
  async initialize(): Promise<void> {
    if (this.initialized) {
      return;
    }
    
    // Ensure directory exists
    const dir = path.dirname(this.filePath);
    await fs.mkdir(dir, { recursive: true });
    
    // Check if file exists
    try {
      await fs.access(this.filePath);
    } catch {
      // File doesn't exist, create with headers
      await fs.writeFile(this.filePath, CSV_HEADERS.join(',') + '\n', 'utf-8');
    }
    
    this.initialized = true;
  }
  
  /**
   * Log a transaction to the CSV file
   */
  async logTransaction(tx: Transaction): Promise<void> {
    if (!this.initialized) {
      await this.initialize();
    }
    
    const row = [
      tx.timestamp,
      tx.symbol,
      tx.action,
      tx.price.toFixed(8),
      tx.quantity.toFixed(8),
      tx.value.toFixed(2),
      tx.fee.toFixed(4),
      tx.orderId,
      tx.status,
      tx.signalType,
      tx.signalStrength,
      tx.signalConfidence.toFixed(4),
      `"${tx.reason.replace(/"/g, '""')}"`,
      tx.stopLoss.toFixed(8),
      tx.takeProfit.toFixed(8),
      tx.pnl.toFixed(2),
      tx.pnlPercent.toFixed(2),
      tx.portfolioValue.toFixed(2),
    ];
    
    await fs.appendFile(this.filePath, row.join(',') + '\n', 'utf-8');
  }
  
  /**
   * Log a summary row to the CSV file
   */
  async logSummary(summary: Record<string, unknown>): Promise<void> {
    if (!this.initialized) {
      await this.initialize();
    }
    
    const summaryRow = [
      new Date().toISOString(),
      'SUMMARY',
      '-',
      '-',
      '-',
      '-',
      '-',
      '-',
      '-',
      '-',
      '-',
      '-',
      `"${JSON.stringify(summary).replace(/"/g, '""')}"`,
      '-',
      '-',
      '-',
      '-',
      '-',
    ];
    
    await fs.appendFile(this.filePath, summaryRow.join(',') + '\n', 'utf-8');
  }
  
  /**
   * Read all transactions from the CSV file
   */
  async readTransactions(): Promise<Transaction[]> {
    try {
      const content = await fs.readFile(this.filePath, 'utf-8');
      const lines = content.trim().split('\n');
      
      // Skip header
      const dataLines = lines.slice(1);
      
      return dataLines
        .filter(line => !line.includes('SUMMARY'))
        .map(line => this.parseCSVLine(line))
        .filter((tx): tx is Transaction => tx !== null);
    } catch {
      return [];
    }
  }
  
  /**
   * Parse a CSV line into a Transaction object
   */
  private parseCSVLine(line: string): Transaction | null {
    try {
      // Handle quoted fields with commas
      const values: string[] = [];
      let current = '';
      let inQuotes = false;
      
      for (const char of line) {
        if (char === '"') {
          inQuotes = !inQuotes;
        } else if (char === ',' && !inQuotes) {
          values.push(current);
          current = '';
        } else {
          current += char;
        }
      }
      values.push(current);
      
      if (values.length < 18) {
        return null;
      }
      
      return {
        timestamp: values[0],
        symbol: values[1],
        action: values[2] as 'BUY' | 'SELL',
        price: parseFloat(values[3]),
        quantity: parseFloat(values[4]),
        value: parseFloat(values[5]),
        fee: parseFloat(values[6]),
        orderId: values[7],
        status: values[8] as Transaction['status'],
        signalType: values[9],
        signalStrength: values[10],
        signalConfidence: parseFloat(values[11]),
        reason: values[12],
        stopLoss: parseFloat(values[13]),
        takeProfit: parseFloat(values[14]),
        pnl: parseFloat(values[15]),
        pnlPercent: parseFloat(values[16]),
        portfolioValue: parseFloat(values[17]),
      };
    } catch {
      return null;
    }
  }
  
  /**
   * Get trading statistics from the log
   */
  async getStatistics(): Promise<{
    totalTrades: number;
    buyTrades: number;
    sellTrades: number;
    winningTrades: number;
    losingTrades: number;
    totalPnL: number;
    averagePnL: number;
    winRate: number;
    totalVolume: number;
    totalFees: number;
  }> {
    const transactions = await this.readTransactions();
    
    const stats = {
      totalTrades: transactions.length,
      buyTrades: transactions.filter(t => t.action === 'BUY').length,
      sellTrades: transactions.filter(t => t.action === 'SELL').length,
      winningTrades: transactions.filter(t => t.pnl > 0).length,
      losingTrades: transactions.filter(t => t.pnl < 0).length,
      totalPnL: transactions.reduce((sum, t) => sum + t.pnl, 0),
      averagePnL: 0,
      winRate: 0,
      totalVolume: transactions.reduce((sum, t) => sum + t.value, 0),
      totalFees: transactions.reduce((sum, t) => sum + t.fee, 0),
    };
    
    if (stats.sellTrades > 0) {
      stats.averagePnL = stats.totalPnL / stats.sellTrades;
      stats.winRate = (stats.winningTrades / stats.sellTrades) * 100;
    }
    
    return stats;
  }
  
  /**
   * Export transactions to a new CSV file with filtering
   */
  async exportFiltered(
    outputPath: string,
    filter: {
      symbol?: string;
      action?: 'BUY' | 'SELL';
      startDate?: Date;
      endDate?: Date;
      minPnL?: number;
    } = {}
  ): Promise<number> {
    const transactions = await this.readTransactions();
    
    const filtered = transactions.filter(tx => {
      if (filter.symbol && tx.symbol !== filter.symbol) return false;
      if (filter.action && tx.action !== filter.action) return false;
      if (filter.startDate && new Date(tx.timestamp) < filter.startDate) return false;
      if (filter.endDate && new Date(tx.timestamp) > filter.endDate) return false;
      if (filter.minPnL !== undefined && tx.pnl < filter.minPnL) return false;
      return true;
    });
    
    // Write filtered transactions
    const header = CSV_HEADERS.join(',') + '\n';
    const rows = filtered.map(tx => [
      tx.timestamp,
      tx.symbol,
      tx.action,
      tx.price.toFixed(8),
      tx.quantity.toFixed(8),
      tx.value.toFixed(2),
      tx.fee.toFixed(4),
      tx.orderId,
      tx.status,
      tx.signalType,
      tx.signalStrength,
      tx.signalConfidence.toFixed(4),
      `"${tx.reason.replace(/"/g, '""')}"`,
      tx.stopLoss.toFixed(8),
      tx.takeProfit.toFixed(8),
      tx.pnl.toFixed(2),
      tx.pnlPercent.toFixed(2),
      tx.portfolioValue.toFixed(2),
    ].join(','));
    
    await fs.writeFile(outputPath, header + rows.join('\n'), 'utf-8');
    
    return filtered.length;
  }
}

