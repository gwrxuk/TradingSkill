/**
 * Skill: Trading Journal
 * 
 * Comprehensive trading journal for documenting trades,
 * analyzing performance, and continuous improvement.
 */

import * as fs from 'fs/promises';
import * as path from 'path';

const JOURNAL_FILE = 'workspace/trading-journal.json';

export interface TradeEntry {
  id: string;
  symbol: string;
  side: 'buy' | 'sell';
  price: number;
  quantity: number;
  value: number;
  strategy: string;
  rationale: string;
  confidence: number;
  marketCondition?: string;
  emotions?: string;
  screenshot?: string;
  notes?: string;
  entryTime: string;
  exitTime?: string;
  exitPrice?: number;
  exitReason?: string;
  pnl?: number;
  pnlPercent?: number;
  lessonsLearned?: string;
  rating?: number;
  wouldRepeat?: boolean;
  tags?: string[];
}

export interface LogTradeEntryInput {
  symbol: string;
  side: 'buy' | 'sell';
  price: number;
  quantity: number;
  strategy: string;
  rationale: string;
  confidence: number;
  marketCondition?: string;
  emotions?: string;
  screenshot?: string;
  notes?: string;
  tags?: string[];
}

export interface LogTradeExitInput {
  entryId: string;
  exitPrice: number;
  exitReason: string;
  lessonsLearned?: string;
  rating?: number;
  wouldRepeat?: boolean;
}

export interface JournalReview {
  period: { start: string; end: string };
  statistics: {
    totalTrades: number;
    openTrades: number;
    closedTrades: number;
    winRate: number;
    avgWin: number;
    avgLoss: number;
    profitFactor: number;
    totalPnL: number;
    avgConfidence: number;
    avgRating: number;
  };
  byStrategy: Record<string, {
    trades: number;
    winRate: number;
    pnl: number;
  }>;
  byEmotion: Record<string, {
    trades: number;
    winRate: number;
  }>;
  patterns: {
    bestTimeOfDay: string;
    worstTimeOfDay: string;
    bestDayOfWeek: string;
    emotionalPatterns: string[];
  };
  topLessons: string[];
  improvements: string[];
}

/**
 * Load journal entries from storage
 */
async function loadJournal(): Promise<TradeEntry[]> {
  try {
    const data = await fs.readFile(JOURNAL_FILE, 'utf-8');
    return JSON.parse(data);
  } catch {
    return [];
  }
}

/**
 * Save journal entries to storage
 */
async function saveJournal(entries: TradeEntry[]): Promise<void> {
  await fs.mkdir(path.dirname(JOURNAL_FILE), { recursive: true });
  await fs.writeFile(JOURNAL_FILE, JSON.stringify(entries, null, 2), 'utf-8');
}

/**
 * Log a new trade entry
 */
export async function logTradeEntry(input: LogTradeEntryInput): Promise<string> {
  const entries = await loadJournal();
  
  const entry: TradeEntry = {
    id: `trade_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    ...input,
    value: input.price * input.quantity,
    entryTime: new Date().toISOString(),
  };
  
  entries.push(entry);
  await saveJournal(entries);
  
  return entry.id;
}

/**
 * Log trade exit
 */
export async function logTradeExit(input: LogTradeExitInput): Promise<TradeEntry | null> {
  const entries = await loadJournal();
  const entry = entries.find(e => e.id === input.entryId);
  
  if (!entry) return null;
  
  entry.exitTime = new Date().toISOString();
  entry.exitPrice = input.exitPrice;
  entry.exitReason = input.exitReason;
  entry.lessonsLearned = input.lessonsLearned;
  entry.rating = input.rating;
  entry.wouldRepeat = input.wouldRepeat;
  
  // Calculate P&L
  if (entry.side === 'buy') {
    entry.pnl = (input.exitPrice - entry.price) * entry.quantity;
  } else {
    entry.pnl = (entry.price - input.exitPrice) * entry.quantity;
  }
  entry.pnlPercent = (entry.pnl / entry.value) * 100;
  
  await saveJournal(entries);
  return entry;
}

/**
 * Get journal review for a period
 */
export async function getJournalReview(options: {
  period?: 'daily' | 'weekly' | 'monthly' | 'all';
  startDate?: string;
  endDate?: string;
  includeStats?: boolean;
  includeLessons?: boolean;
} = {}): Promise<JournalReview> {
  const {
    period = 'monthly',
    includeStats = true,
    includeLessons = true,
  } = options;
  
  const entries = await loadJournal();
  
  // Determine date range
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
    default:
      startDate = new Date(0);
  }
  
  if (options.startDate) {
    startDate = new Date(options.startDate);
  }
  
  const endDate = options.endDate ? new Date(options.endDate) : now;
  
  // Filter entries
  const periodEntries = entries.filter(e => {
    const entryDate = new Date(e.entryTime);
    return entryDate >= startDate && entryDate <= endDate;
  });
  
  // Calculate statistics
  const closedTrades = periodEntries.filter(e => e.exitTime);
  const wins = closedTrades.filter(e => (e.pnl || 0) > 0);
  const losses = closedTrades.filter(e => (e.pnl || 0) < 0);
  
  const avgWin = wins.length > 0
    ? wins.reduce((sum, e) => sum + (e.pnl || 0), 0) / wins.length
    : 0;
  
  const avgLoss = losses.length > 0
    ? Math.abs(losses.reduce((sum, e) => sum + (e.pnl || 0), 0) / losses.length)
    : 0;
  
  const totalWins = wins.reduce((sum, e) => sum + (e.pnl || 0), 0);
  const totalLosses = Math.abs(losses.reduce((sum, e) => sum + (e.pnl || 0), 0));
  
  // By strategy
  const byStrategy: Record<string, { trades: number; wins: number; pnl: number }> = {};
  for (const entry of closedTrades) {
    if (!byStrategy[entry.strategy]) {
      byStrategy[entry.strategy] = { trades: 0, wins: 0, pnl: 0 };
    }
    byStrategy[entry.strategy].trades++;
    if ((entry.pnl || 0) > 0) byStrategy[entry.strategy].wins++;
    byStrategy[entry.strategy].pnl += entry.pnl || 0;
  }
  
  // By emotion
  const byEmotion: Record<string, { trades: number; wins: number }> = {};
  for (const entry of closedTrades) {
    const emotion = entry.emotions || 'neutral';
    if (!byEmotion[emotion]) {
      byEmotion[emotion] = { trades: 0, wins: 0 };
    }
    byEmotion[emotion].trades++;
    if ((entry.pnl || 0) > 0) byEmotion[emotion].wins++;
  }
  
  // Analyze patterns
  const hourCounts: Record<number, { trades: number; wins: number }> = {};
  const dayCounts: Record<number, { trades: number; wins: number }> = {};
  
  for (const entry of closedTrades) {
    const date = new Date(entry.entryTime);
    const hour = date.getHours();
    const day = date.getDay();
    
    if (!hourCounts[hour]) hourCounts[hour] = { trades: 0, wins: 0 };
    if (!dayCounts[day]) dayCounts[day] = { trades: 0, wins: 0 };
    
    hourCounts[hour].trades++;
    dayCounts[day].trades++;
    
    if ((entry.pnl || 0) > 0) {
      hourCounts[hour].wins++;
      dayCounts[day].wins++;
    }
  }
  
  // Find best/worst times
  let bestHour = 0, worstHour = 0, bestWinRate = 0, worstWinRate = 100;
  for (const [hour, data] of Object.entries(hourCounts)) {
    const winRate = data.trades > 0 ? (data.wins / data.trades) * 100 : 0;
    if (winRate > bestWinRate) {
      bestWinRate = winRate;
      bestHour = parseInt(hour);
    }
    if (winRate < worstWinRate && data.trades >= 3) {
      worstWinRate = winRate;
      worstHour = parseInt(hour);
    }
  }
  
  let bestDay = 0, bestDayWinRate = 0;
  const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  for (const [day, data] of Object.entries(dayCounts)) {
    const winRate = data.trades > 0 ? (data.wins / data.trades) * 100 : 0;
    if (winRate > bestDayWinRate) {
      bestDayWinRate = winRate;
      bestDay = parseInt(day);
    }
  }
  
  // Emotional patterns
  const emotionalPatterns: string[] = [];
  for (const [emotion, data] of Object.entries(byEmotion)) {
    const winRate = data.trades > 0 ? (data.wins / data.trades) * 100 : 0;
    if (data.trades >= 3) {
      if (winRate > 60) {
        emotionalPatterns.push(`Better performance when feeling ${emotion}`);
      } else if (winRate < 40) {
        emotionalPatterns.push(`Poor performance when feeling ${emotion}`);
      }
    }
  }
  
  // Collect lessons
  const lessons = closedTrades
    .filter(e => e.lessonsLearned)
    .map(e => e.lessonsLearned as string);
  
  // Count lesson frequency
  const lessonCounts: Record<string, number> = {};
  for (const lesson of lessons) {
    const normalized = lesson.toLowerCase().trim();
    lessonCounts[normalized] = (lessonCounts[normalized] || 0) + 1;
  }
  
  const topLessons = Object.entries(lessonCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([lesson]) => lesson);
  
  // Generate improvement suggestions
  const improvements: string[] = [];
  
  if (avgLoss > avgWin * 1.5) {
    improvements.push('Cut losses earlier - average loss exceeds average win');
  }
  
  if (wins.length < losses.length && closedTrades.length >= 10) {
    improvements.push('Improve entry criteria - win rate below 50%');
  }
  
  if (emotionalPatterns.some(p => p.includes('anxious') && p.includes('Poor'))) {
    improvements.push('Avoid trading when feeling anxious');
  }
  
  const lowRatedTrades = closedTrades.filter(e => e.rating && e.rating <= 4);
  if (lowRatedTrades.length > closedTrades.length * 0.3) {
    improvements.push('Many low-quality trades - be more selective');
  }
  
  return {
    period: {
      start: startDate.toISOString(),
      end: endDate.toISOString(),
    },
    statistics: {
      totalTrades: periodEntries.length,
      openTrades: periodEntries.length - closedTrades.length,
      closedTrades: closedTrades.length,
      winRate: closedTrades.length > 0 ? (wins.length / closedTrades.length) * 100 : 0,
      avgWin,
      avgLoss,
      profitFactor: totalLosses > 0 ? totalWins / totalLosses : totalWins > 0 ? Infinity : 0,
      totalPnL: closedTrades.reduce((sum, e) => sum + (e.pnl || 0), 0),
      avgConfidence: periodEntries.length > 0
        ? periodEntries.reduce((sum, e) => sum + e.confidence, 0) / periodEntries.length
        : 0,
      avgRating: closedTrades.filter(e => e.rating).length > 0
        ? closedTrades.filter(e => e.rating).reduce((sum, e) => sum + (e.rating || 0), 0) / 
          closedTrades.filter(e => e.rating).length
        : 0,
    },
    byStrategy: Object.fromEntries(
      Object.entries(byStrategy).map(([strategy, data]) => [
        strategy,
        {
          trades: data.trades,
          winRate: data.trades > 0 ? (data.wins / data.trades) * 100 : 0,
          pnl: data.pnl,
        },
      ])
    ),
    byEmotion: Object.fromEntries(
      Object.entries(byEmotion).map(([emotion, data]) => [
        emotion,
        {
          trades: data.trades,
          winRate: data.trades > 0 ? (data.wins / data.trades) * 100 : 0,
        },
      ])
    ),
    patterns: {
      bestTimeOfDay: `${bestHour}:00 - ${bestHour + 1}:00`,
      worstTimeOfDay: `${worstHour}:00 - ${worstHour + 1}:00`,
      bestDayOfWeek: dayNames[bestDay],
      emotionalPatterns,
    },
    topLessons,
    improvements,
  };
}

/**
 * Get recent trades
 */
export async function getRecentTrades(limit: number = 10): Promise<TradeEntry[]> {
  const entries = await loadJournal();
  return entries
    .sort((a, b) => new Date(b.entryTime).getTime() - new Date(a.entryTime).getTime())
    .slice(0, limit);
}

/**
 * Search trades by strategy or notes
 */
export async function searchTrades(query: string): Promise<TradeEntry[]> {
  const entries = await loadJournal();
  const lowerQuery = query.toLowerCase();
  
  return entries.filter(e => 
    e.strategy.toLowerCase().includes(lowerQuery) ||
    e.rationale.toLowerCase().includes(lowerQuery) ||
    (e.notes || '').toLowerCase().includes(lowerQuery) ||
    (e.lessonsLearned || '').toLowerCase().includes(lowerQuery)
  );
}

/**
 * Export journal to CSV
 */
export async function exportJournalToCsv(
  outputPath: string = 'workspace/trading-journal.csv'
): Promise<string> {
  const entries = await loadJournal();
  
  const headers = [
    'Entry Time', 'Exit Time', 'Symbol', 'Side', 'Entry Price', 'Exit Price',
    'Quantity', 'Value', 'P&L', 'P&L %', 'Strategy', 'Confidence', 'Rating',
    'Rationale', 'Exit Reason', 'Lessons Learned', 'Emotions', 'Market Condition',
  ];
  
  const rows = entries.map(e => [
    e.entryTime,
    e.exitTime || '',
    e.symbol,
    e.side,
    e.price.toString(),
    e.exitPrice?.toString() || '',
    e.quantity.toString(),
    e.value.toFixed(2),
    e.pnl?.toFixed(2) || '',
    e.pnlPercent?.toFixed(2) || '',
    e.strategy,
    e.confidence.toString(),
    e.rating?.toString() || '',
    `"${e.rationale.replace(/"/g, '""')}"`,
    `"${(e.exitReason || '').replace(/"/g, '""')}"`,
    `"${(e.lessonsLearned || '').replace(/"/g, '""')}"`,
    e.emotions || '',
    e.marketCondition || '',
  ]);
  
  const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
  
  await fs.mkdir(path.dirname(outputPath), { recursive: true });
  await fs.writeFile(outputPath, csv, 'utf-8');
  
  return outputPath;
}

