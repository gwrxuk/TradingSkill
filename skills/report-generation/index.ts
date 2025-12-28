/**
 * Skill: Report Generation
 * 
 * Generate comprehensive trading reports in multiple formats.
 * Combines data from various sources for professional reports.
 */

import * as fs from 'fs/promises';
import * as path from 'path';
import { analyzePortfolio } from '../portfolio-analysis/index.js';
import { analyzeMarketData } from '../data-analysis/index.js';
import { getJournalReview } from '../trading-journal/index.js';
import { TransactionLogger } from '../../src/trading/logger.js';

export type ReportType = 
  | 'performance'
  | 'portfolio'
  | 'transactions'
  | 'tax'
  | 'journal'
  | 'daily'
  | 'weekly'
  | 'monthly'
  | 'custom';

export type ReportFormat = 'markdown' | 'csv' | 'html' | 'json';

export interface ReportConfig {
  type: ReportType;
  period?: 'daily' | 'weekly' | 'monthly' | 'quarterly' | 'yearly' | 'all';
  format?: ReportFormat;
  outputPath?: string;
  title?: string;
  author?: string;
  sections?: string[];
  includeCharts?: boolean;
  includeTransactions?: boolean;
  symbols?: string[];
  transactionLogPath?: string;
}

export interface GeneratedReport {
  title: string;
  type: ReportType;
  format: ReportFormat;
  generatedAt: string;
  period: { start: string; end: string };
  content: string;
  filePath: string;
}

/**
 * Generate a trading report
 */
export async function generateReport(config: ReportConfig): Promise<GeneratedReport> {
  const {
    type,
    period = 'monthly',
    format = 'markdown',
    title = generateDefaultTitle(type, period),
    author = 'Trading System',
    sections = getDefaultSections(type),
    includeCharts = false,
    includeTransactions = true,
    symbols = ['BTC/USDT', 'ETH/USDT'],
    transactionLogPath = 'workspace/transactions.csv',
  } = config;
  
  // Determine date range
  const { startDate, endDate } = getDateRange(period);
  
  // Gather data
  const data = await gatherReportData({
    symbols,
    startDate,
    endDate,
    includeTransactions,
    transactionLogPath,
  });
  
  // Generate content based on format
  let content: string;
  let extension: string;
  
  switch (format) {
    case 'markdown':
      content = generateMarkdownReport(title, author, data, sections);
      extension = 'md';
      break;
    case 'csv':
      content = generateCsvReport(data);
      extension = 'csv';
      break;
    case 'html':
      content = generateHtmlReport(title, author, data, sections);
      extension = 'html';
      break;
    case 'json':
      content = JSON.stringify({ title, author, data, generatedAt: new Date().toISOString() }, null, 2);
      extension = 'json';
      break;
    default:
      content = generateMarkdownReport(title, author, data, sections);
      extension = 'md';
  }
  
  // Determine output path
  const timestamp = new Date().toISOString().split('T')[0];
  const fileName = `${type}-report-${timestamp}.${extension}`;
  const outputPath = config.outputPath || `workspace/reports/${fileName}`;
  
  // Save report
  await fs.mkdir(path.dirname(outputPath), { recursive: true });
  await fs.writeFile(outputPath, content, 'utf-8');
  
  return {
    title,
    type,
    format,
    generatedAt: new Date().toISOString(),
    period: { start: startDate.toISOString(), end: endDate.toISOString() },
    content,
    filePath: outputPath,
  };
}

/**
 * Generate default title based on type and period
 */
function generateDefaultTitle(type: ReportType, period: string): string {
  const now = new Date();
  const periodStr = period.charAt(0).toUpperCase() + period.slice(1);
  const typeStr = type.charAt(0).toUpperCase() + type.slice(1);
  
  return `${periodStr} ${typeStr} Report - ${now.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}`;
}

/**
 * Get default sections for report type
 */
function getDefaultSections(type: ReportType): string[] {
  switch (type) {
    case 'performance':
      return ['summary', 'metrics', 'trades', 'analysis'];
    case 'portfolio':
      return ['summary', 'holdings', 'allocation', 'risk'];
    case 'transactions':
      return ['transactions'];
    case 'tax':
      return ['summary', 'gains', 'losses', 'transactions'];
    case 'journal':
      return ['summary', 'trades', 'lessons', 'patterns'];
    case 'daily':
      return ['summary', 'trades', 'positions'];
    case 'weekly':
      return ['summary', 'metrics', 'trades', 'analysis'];
    case 'monthly':
      return ['summary', 'metrics', 'holdings', 'trades', 'analysis', 'lessons'];
    default:
      return ['summary'];
  }
}

/**
 * Get date range for period
 */
function getDateRange(period: string): { startDate: Date; endDate: Date } {
  const now = new Date();
  let startDate: Date;
  
  switch (period) {
    case 'daily':
      startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      break;
    case 'weekly':
      startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      break;
    case 'monthly':
      startDate = new Date(now.getFullYear(), now.getMonth(), 1);
      break;
    case 'quarterly':
      const quarter = Math.floor(now.getMonth() / 3);
      startDate = new Date(now.getFullYear(), quarter * 3, 1);
      break;
    case 'yearly':
      startDate = new Date(now.getFullYear(), 0, 1);
      break;
    default:
      startDate = new Date(0);
  }
  
  return { startDate, endDate: now };
}

/**
 * Gather all data for the report
 */
async function gatherReportData(options: {
  symbols: string[];
  startDate: Date;
  endDate: Date;
  includeTransactions: boolean;
  transactionLogPath: string;
}): Promise<Record<string, unknown>> {
  const data: Record<string, unknown> = {};
  
  try {
    // Portfolio data
    const portfolio = await analyzePortfolio({});
    data.portfolio = portfolio;
  } catch {
    data.portfolio = null;
  }
  
  try {
    // Market analysis
    const analysis = await analyzeMarketData({ symbols: options.symbols });
    data.analysis = analysis;
  } catch {
    data.analysis = null;
  }
  
  try {
    // Journal review
    const journal = await getJournalReview({ period: 'monthly' });
    data.journal = journal;
  } catch {
    data.journal = null;
  }
  
  // Transactions
  if (options.includeTransactions) {
    try {
      const logger = new TransactionLogger(options.transactionLogPath);
      const transactions = await logger.readTransactions();
      const stats = await logger.getStatistics();
      data.transactions = transactions;
      data.transactionStats = stats;
    } catch {
      data.transactions = [];
      data.transactionStats = null;
    }
  }
  
  return data;
}

/**
 * Generate Markdown report
 */
function generateMarkdownReport(
  title: string,
  author: string,
  data: Record<string, unknown>,
  sections: string[]
): string {
  const lines: string[] = [];
  
  // Header
  lines.push(`# ${title}`);
  lines.push('');
  lines.push(`**Generated:** ${new Date().toISOString()}`);
  lines.push(`**Author:** ${author}`);
  lines.push('');
  lines.push('---');
  lines.push('');
  
  // Summary section
  if (sections.includes('summary')) {
    lines.push('## Executive Summary');
    lines.push('');
    
    const portfolio = data.portfolio as Record<string, unknown> | null;
    if (portfolio?.summary) {
      const summary = portfolio.summary as Record<string, number>;
      lines.push(`- **Portfolio Value:** $${summary.totalValue?.toFixed(2) || 'N/A'}`);
      lines.push(`- **Total P&L:** $${summary.totalPnL?.toFixed(2) || 'N/A'}`);
      lines.push(`- **ROI:** ${summary.roiPercent?.toFixed(2) || 'N/A'}%`);
    }
    
    const stats = data.transactionStats as Record<string, number> | null;
    if (stats) {
      lines.push(`- **Total Trades:** ${stats.totalTrades || 0}`);
      lines.push(`- **Win Rate:** ${stats.winRate?.toFixed(1) || 'N/A'}%`);
    }
    
    lines.push('');
  }
  
  // Metrics section
  if (sections.includes('metrics')) {
    lines.push('## Performance Metrics');
    lines.push('');
    lines.push('| Metric | Value |');
    lines.push('|--------|-------|');
    
    const portfolio = data.portfolio as Record<string, unknown> | null;
    if (portfolio?.metrics) {
      const metrics = portfolio.metrics as Record<string, number>;
      lines.push(`| Sharpe Ratio | ${metrics.sharpeRatio?.toFixed(2) || 'N/A'} |`);
      lines.push(`| Max Drawdown | ${metrics.maxDrawdown?.toFixed(2) || 'N/A'}% |`);
      lines.push(`| Volatility | ${metrics.volatility?.toFixed(2) || 'N/A'}% |`);
      lines.push(`| Win Rate | ${metrics.winRate?.toFixed(1) || 'N/A'}% |`);
    }
    
    lines.push('');
  }
  
  // Holdings section
  if (sections.includes('holdings')) {
    lines.push('## Portfolio Holdings');
    lines.push('');
    lines.push('| Asset | Quantity | Value | Allocation | P&L % |');
    lines.push('|-------|----------|-------|------------|-------|');
    
    const portfolio = data.portfolio as Record<string, unknown> | null;
    if (portfolio?.holdings) {
      const holdings = portfolio.holdings as Array<Record<string, unknown>>;
      for (const h of holdings.slice(0, 10)) {
        lines.push(`| ${h.symbol} | ${(h.quantity as number).toFixed(4)} | $${(h.value as number).toFixed(2)} | ${(h.allocation as number).toFixed(1)}% | ${(h.pnlPercent as number).toFixed(2)}% |`);
      }
    }
    
    lines.push('');
  }
  
  // Trades section
  if (sections.includes('trades')) {
    lines.push('## Recent Trades');
    lines.push('');
    
    const transactions = data.transactions as Array<Record<string, unknown>> || [];
    if (transactions.length > 0) {
      lines.push('| Date | Symbol | Side | Price | P&L |');
      lines.push('|------|--------|------|-------|-----|');
      
      for (const t of transactions.slice(-10)) {
        const date = new Date(t.timestamp as string).toLocaleDateString();
        lines.push(`| ${date} | ${t.symbol} | ${t.action} | $${(t.price as number).toFixed(2)} | $${(t.pnl as number).toFixed(2)} |`);
      }
    } else {
      lines.push('*No trades in this period*');
    }
    
    lines.push('');
  }
  
  // Analysis section
  if (sections.includes('analysis')) {
    lines.push('## Market Analysis');
    lines.push('');
    
    const analysis = data.analysis as Record<string, unknown> | null;
    if (analysis?.recommendations) {
      lines.push('### Recommendations');
      for (const rec of (analysis.recommendations as string[]).slice(0, 5)) {
        lines.push(`- ${rec}`);
      }
    }
    
    lines.push('');
  }
  
  // Lessons section
  if (sections.includes('lessons')) {
    lines.push('## Key Lessons');
    lines.push('');
    
    const journal = data.journal as Record<string, unknown> | null;
    if (journal?.topLessons) {
      for (const lesson of (journal.topLessons as string[]).slice(0, 5)) {
        lines.push(`- ${lesson}`);
      }
    }
    
    if (journal?.improvements) {
      lines.push('');
      lines.push('### Areas for Improvement');
      for (const imp of (journal.improvements as string[]).slice(0, 3)) {
        lines.push(`- ${imp}`);
      }
    }
    
    lines.push('');
  }
  
  // Footer
  lines.push('---');
  lines.push('');
  lines.push('*Report generated by MCP Trading System*');
  
  return lines.join('\n');
}

/**
 * Generate CSV report
 */
function generateCsvReport(data: Record<string, unknown>): string {
  const lines: string[] = [];
  
  // Transaction data
  const transactions = data.transactions as Array<Record<string, unknown>> || [];
  
  if (transactions.length > 0) {
    const headers = Object.keys(transactions[0]);
    lines.push(headers.join(','));
    
    for (const t of transactions) {
      const values = headers.map(h => {
        const val = t[h];
        if (typeof val === 'string' && val.includes(',')) {
          return `"${val}"`;
        }
        return String(val ?? '');
      });
      lines.push(values.join(','));
    }
  }
  
  return lines.join('\n');
}

/**
 * Generate HTML report
 */
function generateHtmlReport(
  title: string,
  author: string,
  data: Record<string, unknown>,
  sections: string[]
): string {
  const markdown = generateMarkdownReport(title, author, data, sections);
  
  // Simple markdown to HTML conversion
  const html = markdown
    .replace(/^# (.*$)/gm, '<h1>$1</h1>')
    .replace(/^## (.*$)/gm, '<h2>$1</h2>')
    .replace(/^### (.*$)/gm, '<h3>$1</h3>')
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.*?)\*/g, '<em>$1</em>')
    .replace(/^- (.*$)/gm, '<li>$1</li>')
    .replace(/\n\n/g, '</p><p>')
    .replace(/---/g, '<hr>');
  
  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>${title}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 900px; margin: 0 auto; padding: 20px; line-height: 1.6; }
    h1 { color: #1a1a2e; border-bottom: 2px solid #16213e; padding-bottom: 10px; }
    h2 { color: #16213e; margin-top: 30px; }
    table { border-collapse: collapse; width: 100%; margin: 20px 0; }
    th, td { border: 1px solid #ddd; padding: 12px; text-align: left; }
    th { background: #16213e; color: white; }
    tr:nth-child(even) { background: #f9f9f9; }
    hr { border: none; border-top: 1px solid #ddd; margin: 30px 0; }
    li { margin: 5px 0; }
  </style>
</head>
<body>
${html}
</body>
</html>`;
}

/**
 * Quick daily report
 */
export async function generateDailyReport(): Promise<GeneratedReport> {
  return generateReport({
    type: 'daily',
    period: 'daily',
    format: 'markdown',
  });
}

/**
 * Quick weekly report
 */
export async function generateWeeklyReport(): Promise<GeneratedReport> {
  return generateReport({
    type: 'weekly',
    period: 'weekly',
    format: 'markdown',
  });
}

/**
 * Quick monthly report
 */
export async function generateMonthlyReport(): Promise<GeneratedReport> {
  return generateReport({
    type: 'monthly',
    period: 'monthly',
    format: 'markdown',
  });
}

/**
 * Generate tax report
 */
export async function generateTaxReport(year: number): Promise<GeneratedReport> {
  return generateReport({
    type: 'tax',
    period: 'yearly',
    format: 'csv',
    title: `Tax Report - ${year}`,
  });
}

