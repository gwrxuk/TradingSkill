/**
 * Skill: Market Alerts
 * 
 * Monitor markets and trigger alerts based on various conditions
 * including price levels, technical indicators, and volume spikes.
 */

import * as exchange from '../../servers/crypto-exchange/index.js';
import { rsi } from '../../src/trading/indicators.js';
import * as fs from 'fs/promises';
import * as path from 'path';

export type AlertType = 
  | 'price_above'
  | 'price_below'
  | 'price_change'
  | 'volume_spike'
  | 'rsi_oversold'
  | 'rsi_overbought'
  | 'ma_crossover'
  | 'breakout'
  | 'breakdown';

export interface AlertConfig {
  /** Trading pair symbol */
  symbol: string;
  /** Type of alert */
  type: AlertType;
  /** Threshold value */
  value: number;
  /** Custom message */
  message?: string;
  /** Alert expiration time */
  expiresAt?: string;
  /** Allow repeat triggers */
  repeat?: boolean;
  /** Cooldown between repeats (minutes) */
  cooldown?: number;
}

export interface Alert extends AlertConfig {
  id: string;
  createdAt: string;
  lastTriggeredAt?: string;
  triggerCount: number;
  active: boolean;
}

export interface TriggeredAlert {
  id: string;
  symbol: string;
  type: AlertType;
  triggeredAt: string;
  currentValue: number;
  thresholdValue: number;
  message: string;
}

const ALERTS_FILE = 'workspace/alerts.json';

/**
 * Load alerts from storage
 */
async function loadAlerts(): Promise<Alert[]> {
  try {
    const data = await fs.readFile(ALERTS_FILE, 'utf-8');
    return JSON.parse(data);
  } catch {
    return [];
  }
}

/**
 * Save alerts to storage
 */
async function saveAlerts(alerts: Alert[]): Promise<void> {
  await fs.mkdir(path.dirname(ALERTS_FILE), { recursive: true });
  await fs.writeFile(ALERTS_FILE, JSON.stringify(alerts, null, 2), 'utf-8');
}

/**
 * Create a new market alert
 */
export async function createAlert(config: AlertConfig): Promise<Alert> {
  const alerts = await loadAlerts();
  
  const alert: Alert = {
    ...config,
    id: `alert_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    createdAt: new Date().toISOString(),
    triggerCount: 0,
    active: true,
    message: config.message || generateDefaultMessage(config),
  };
  
  alerts.push(alert);
  await saveAlerts(alerts);
  
  return alert;
}

/**
 * Generate default message for alert
 */
function generateDefaultMessage(config: AlertConfig): string {
  const symbol = config.symbol.split('/')[0];
  
  switch (config.type) {
    case 'price_above':
      return `${symbol} price above $${config.value}`;
    case 'price_below':
      return `${symbol} price below $${config.value}`;
    case 'price_change':
      return `${symbol} moved ${config.value}%`;
    case 'volume_spike':
      return `${symbol} volume spike (${config.value}x average)`;
    case 'rsi_oversold':
      return `${symbol} RSI oversold (below ${config.value})`;
    case 'rsi_overbought':
      return `${symbol} RSI overbought (above ${config.value})`;
    case 'ma_crossover':
      return `${symbol} moving average crossover`;
    case 'breakout':
      return `${symbol} breakout above $${config.value}`;
    case 'breakdown':
      return `${symbol} breakdown below $${config.value}`;
    default:
      return `${symbol} alert triggered`;
  }
}

/**
 * Check all alerts and return triggered ones
 */
export async function checkAlerts(): Promise<TriggeredAlert[]> {
  const alerts = await loadAlerts();
  const triggered: TriggeredAlert[] = [];
  const now = new Date();
  
  for (const alert of alerts) {
    if (!alert.active) continue;
    
    // Check expiration
    if (alert.expiresAt && new Date(alert.expiresAt) < now) {
      alert.active = false;
      continue;
    }
    
    // Check cooldown
    if (alert.lastTriggeredAt && alert.cooldown) {
      const lastTrigger = new Date(alert.lastTriggeredAt);
      const cooldownMs = alert.cooldown * 60 * 1000;
      if (now.getTime() - lastTrigger.getTime() < cooldownMs) {
        continue;
      }
    }
    
    // Check if condition is met
    const result = await checkAlertCondition(alert);
    
    if (result.triggered) {
      triggered.push({
        id: alert.id,
        symbol: alert.symbol,
        type: alert.type,
        triggeredAt: now.toISOString(),
        currentValue: result.currentValue,
        thresholdValue: alert.value,
        message: alert.message || '',
      });
      
      alert.lastTriggeredAt = now.toISOString();
      alert.triggerCount++;
      
      if (!alert.repeat) {
        alert.active = false;
      }
    }
  }
  
  await saveAlerts(alerts);
  return triggered;
}

/**
 * Check if an alert condition is met
 */
async function checkAlertCondition(alert: Alert): Promise<{
  triggered: boolean;
  currentValue: number;
}> {
  const { ticker } = await exchange.getPrice({ symbol: alert.symbol });
  
  switch (alert.type) {
    case 'price_above':
      return {
        triggered: ticker.price > alert.value,
        currentValue: ticker.price,
      };
      
    case 'price_below':
      return {
        triggered: ticker.price < alert.value,
        currentValue: ticker.price,
      };
      
    case 'price_change':
      return {
        triggered: Math.abs(ticker.change24h) >= alert.value,
        currentValue: ticker.change24h,
      };
      
    case 'volume_spike': {
      const { klines } = await exchange.getKlines({
        symbol: alert.symbol,
        interval: '1h',
        limit: 24,
      });
      const avgVolume = klines.slice(0, -1).reduce((sum, k) => sum + k.volume, 0) / 23;
      const currentVolume = klines[klines.length - 1].volume;
      return {
        triggered: currentVolume > avgVolume * alert.value,
        currentValue: currentVolume / avgVolume,
      };
    }
      
    case 'rsi_oversold':
    case 'rsi_overbought': {
      const { klines } = await exchange.getKlines({
        symbol: alert.symbol,
        interval: '1h',
        limit: 50,
      });
      const closes = klines.map(k => k.close);
      const rsiValues = rsi(closes, 14);
      const currentRsi = rsiValues[rsiValues.length - 1];
      
      if (alert.type === 'rsi_oversold') {
        return {
          triggered: currentRsi < alert.value,
          currentValue: currentRsi,
        };
      } else {
        return {
          triggered: currentRsi > alert.value,
          currentValue: currentRsi,
        };
      }
    }
      
    case 'breakout':
      return {
        triggered: ticker.price > alert.value && ticker.change24h > 0,
        currentValue: ticker.price,
      };
      
    case 'breakdown':
      return {
        triggered: ticker.price < alert.value && ticker.change24h < 0,
        currentValue: ticker.price,
      };
      
    default:
      return { triggered: false, currentValue: ticker.price };
  }
}

/**
 * Get all active alerts
 */
export async function getActiveAlerts(): Promise<Alert[]> {
  const alerts = await loadAlerts();
  return alerts.filter(a => a.active);
}

/**
 * Delete an alert
 */
export async function deleteAlert(alertId: string): Promise<boolean> {
  const alerts = await loadAlerts();
  const index = alerts.findIndex(a => a.id === alertId);
  
  if (index === -1) return false;
  
  alerts.splice(index, 1);
  await saveAlerts(alerts);
  return true;
}

/**
 * Clear all alerts
 */
export async function clearAllAlerts(): Promise<number> {
  const alerts = await loadAlerts();
  const count = alerts.length;
  await saveAlerts([]);
  return count;
}

/**
 * Create price range alerts
 */
export async function createPriceRangeAlerts(
  symbol: string,
  percentAbove: number = 5,
  percentBelow: number = 5
): Promise<{ above: Alert; below: Alert }> {
  const { ticker } = await exchange.getPrice({ symbol });
  
  const above = await createAlert({
    symbol,
    type: 'price_above',
    value: ticker.price * (1 + percentAbove / 100),
    message: `${symbol} up ${percentAbove}% from $${ticker.price.toFixed(2)}`,
  });
  
  const below = await createAlert({
    symbol,
    type: 'price_below',
    value: ticker.price * (1 - percentBelow / 100),
    message: `${symbol} down ${percentBelow}% from $${ticker.price.toFixed(2)}`,
  });
  
  return { above, below };
}

/**
 * Set up monitoring for a watchlist
 */
export async function setupWatchlistAlerts(
  symbols: string[],
  options: {
    priceChangePercent?: number;
    rsiOversold?: number;
    rsiOverbought?: number;
  } = {}
): Promise<Alert[]> {
  const {
    priceChangePercent = 5,
    rsiOversold = 30,
    rsiOverbought = 70,
  } = options;
  
  const createdAlerts: Alert[] = [];
  
  for (const symbol of symbols) {
    // Price range alerts
    const { above, below } = await createPriceRangeAlerts(
      symbol, 
      priceChangePercent, 
      priceChangePercent
    );
    createdAlerts.push(above, below);
    
    // RSI alerts
    const oversold = await createAlert({
      symbol,
      type: 'rsi_oversold',
      value: rsiOversold,
      repeat: true,
      cooldown: 60, // 1 hour cooldown
    });
    createdAlerts.push(oversold);
    
    const overbought = await createAlert({
      symbol,
      type: 'rsi_overbought',
      value: rsiOverbought,
      repeat: true,
      cooldown: 60,
    });
    createdAlerts.push(overbought);
  }
  
  return createdAlerts;
}

