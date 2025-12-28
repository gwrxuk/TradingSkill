# Skill: Market Alerts

## Purpose
Monitor cryptocurrency markets and trigger alerts based on price movements, technical signals, and custom conditions. Enables automated notifications for trading opportunities.

## When to Use
- Setting price alerts (above/below thresholds)
- Monitoring for technical indicator signals
- Tracking large volume spikes
- Watching for breakouts or breakdowns
- Getting notified of market changes

## Workflow

### Step 1: Create Alert
```typescript
import { createAlert, checkAlerts } from './skills/market-alerts';

// Price alert
await createAlert({
  symbol: 'BTC/USDT',
  type: 'price_above',
  value: 50000,
  message: 'BTC broke $50k!'
});

// Technical alert
await createAlert({
  symbol: 'ETH/USDT',
  type: 'rsi_oversold',
  value: 30,
  message: 'ETH is oversold'
});
```

### Step 2: Check Alerts
```typescript
const triggered = await checkAlerts();

for (const alert of triggered) {
  console.log(`Alert: ${alert.message}`);
  // Send notification via Slack, email, etc.
}
```

## Alert Types

| Type | Description | Value |
|------|-------------|-------|
| price_above | Price rises above value | Price threshold |
| price_below | Price falls below value | Price threshold |
| price_change | Price changes by percentage | Percentage (e.g., 5 for 5%) |
| volume_spike | Volume exceeds multiple of average | Multiple (e.g., 3 for 3x) |
| rsi_oversold | RSI falls below value | RSI level (default 30) |
| rsi_overbought | RSI rises above value | RSI level (default 70) |
| ma_crossover | Moving average crossover | 0 (any crossover) |
| breakout | Price breaks resistance | Resistance price |
| breakdown | Price breaks support | Support price |

## Configuration

```typescript
interface AlertConfig {
  symbol: string;
  type: AlertType;
  value: number;
  message?: string;
  expiresAt?: Date;
  repeat?: boolean;
  cooldown?: number; // minutes
}
```

## Output

```typescript
interface TriggeredAlert {
  id: string;
  symbol: string;
  type: string;
  triggeredAt: string;
  currentValue: number;
  thresholdValue: number;
  message: string;
}
```

## Example: Multi-Asset Monitoring

```typescript
// Set up alerts for watchlist
const watchlist = ['BTC/USDT', 'ETH/USDT', 'SOL/USDT'];

for (const symbol of watchlist) {
  // Price movement alerts
  const { ticker } = await exchange.getPrice({ symbol });
  
  await createAlert({
    symbol,
    type: 'price_above',
    value: ticker.price * 1.05, // 5% above current
    message: `${symbol} up 5%`
  });
  
  await createAlert({
    symbol,
    type: 'price_below',
    value: ticker.price * 0.95, // 5% below current
    message: `${symbol} down 5%`
  });
  
  // RSI alerts
  await createAlert({
    symbol,
    type: 'rsi_oversold',
    value: 30
  });
}

// Check periodically
setInterval(async () => {
  const triggered = await checkAlerts();
  triggered.forEach(alert => notifyUser(alert));
}, 60000);
```

## Best Practices

1. **Use meaningful messages** - Include context in alert messages
2. **Set cooldowns** - Prevent alert spam with repeat cooldowns
3. **Clean up old alerts** - Remove triggered or expired alerts
4. **Combine conditions** - Use multiple alert types for confirmation

## Related Skills
- `auto-trade` - Execute trades on alert triggers
- `data-analysis` - Analyze before setting alerts

