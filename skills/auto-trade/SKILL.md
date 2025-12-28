# Skill: Auto Trade

## Purpose
Executes automatic cryptocurrency trades based on technical analysis signals. Combines multiple indicators (MA Crossover, RSI, MACD, Bollinger Bands) to generate trading decisions.

## When to Use
- Executing single trade decisions based on current market conditions
- Analyzing a symbol for trading opportunities
- Testing trading logic with configurable parameters
- Building automated trading workflows

## Usage

### Execute a Trade

```typescript
import { autoTrade } from './skills/auto-trade';

const result = await autoTrade({
  symbol: 'BTC/USDT',
  positionSize: 100,        // $100 position
  minConfidence: 0.6,       // 60% minimum confidence
  minStrength: 'moderate',  // Minimum signal strength
  stopLossPercent: 0.02,    // 2% stop loss
  takeProfitPercent: 0.04,  // 4% take profit
  logPath: 'workspace/my-trades.csv'
});

if (result.traded) {
  console.log(`Executed ${result.action} at $${result.price}`);
  console.log(`Order ID: ${result.orderId}`);
} else {
  console.log(`No trade: ${result.signal.reason}`);
}
```

### Analyze Only (No Trade)

```typescript
import { analyzeSymbol } from './skills/auto-trade';

const analysis = await analyzeSymbol('ETH/USDT');

console.log(`Price: $${analysis.price}`);
console.log(`24h Change: ${analysis.change24h}%`);
console.log(`Signal: ${analysis.signal.type} (${analysis.signal.strength})`);
console.log(`Confidence: ${(analysis.signal.confidence * 100).toFixed(1)}%`);
console.log(`Indicators:`, analysis.signal.indicators);
```

## Input Parameters

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| symbol | string | Required | Trading pair (e.g., 'BTC/USDT') |
| positionSize | number | 100 | Position size in USDT |
| minConfidence | number | 0.6 | Minimum signal confidence (0-1) |
| minStrength | string | 'moderate' | Minimum signal strength |
| stopLossPercent | number | 0.02 | Stop loss percentage |
| takeProfitPercent | number | 0.04 | Take profit percentage |
| logPath | string | 'workspace/auto-trades.csv' | Transaction log path |

## Output

```typescript
interface AutoTradeResult {
  traded: boolean;       // Whether trade was executed
  action: string;        // 'buy', 'sell', or 'hold'
  orderId?: string;      // Order ID if traded
  price?: number;        // Execution price
  quantity?: number;     // Quantity traded
  signal: {
    type: string;        // Signal type
    strength: string;    // Signal strength
    confidence: number;  // Signal confidence
    reason: string;      // Signal reasoning
  };
  logPath?: string;      // Path to transaction log
}
```

## CSV Transaction Log

Trades are automatically logged to CSV with columns:
- Timestamp, Symbol, Action, Price, Quantity, Value
- Fee, Order ID, Status
- Signal Type, Signal Strength, Signal Confidence, Reason
- Stop Loss, Take Profit, PnL, PnL %, Portfolio Value

## Signal Generation

The combined signal aggregates four strategies:

1. **MA Crossover**: EMA(9) vs EMA(21) crossovers
2. **RSI**: Oversold (<30) and overbought (>70) levels
3. **MACD**: Signal line crossovers and histogram momentum
4. **Bollinger Bands**: Price touching upper/lower bands

Signals are weighted by strength and confidence to determine final action.

## Example Workflow

```typescript
// Daily trading check
import { autoTrade, analyzeSymbol } from './skills/auto-trade';

const symbols = ['BTC/USDT', 'ETH/USDT', 'SOL/USDT'];

for (const symbol of symbols) {
  const analysis = await analyzeSymbol(symbol);
  
  // Only trade strong signals
  if (analysis.signal.type !== 'hold' && analysis.signal.strength === 'strong') {
    const result = await autoTrade({
      symbol,
      positionSize: 200,
      minStrength: 'strong',
      logPath: `workspace/${symbol.replace('/', '-')}-trades.csv`
    });
    
    console.log(`${symbol}: ${result.action} - ${result.traded ? 'EXECUTED' : 'SKIPPED'}`);
  }
}
```

