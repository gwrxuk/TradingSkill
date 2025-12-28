# Skill: Trading Journal

## Purpose
Maintain a comprehensive trading journal for tracking trades, analyzing performance, and improving trading strategy. Documents trades with context, emotions, and lessons learned.

## When to Use
- Recording trade entries and exits
- Documenting trading rationale
- Reviewing past performance
- Identifying patterns in trading behavior
- Continuous improvement of strategy

## Workflow

### Step 1: Log Trade Entry
```typescript
import { logTradeEntry, logTradeExit } from './skills/trading-journal';

const entryId = await logTradeEntry({
  symbol: 'BTC/USDT',
  side: 'buy',
  price: 42000,
  quantity: 0.1,
  strategy: 'MA Crossover',
  rationale: 'Bullish crossover with strong volume',
  confidence: 8,
  marketCondition: 'uptrend',
  emotions: 'calm',
});
```

### Step 2: Log Trade Exit
```typescript
await logTradeExit({
  entryId,
  exitPrice: 44000,
  exitReason: 'Take profit hit',
  lessonsLearned: 'Patience paid off - held through volatility',
  rating: 9,
});
```

### Step 3: Review Performance
```typescript
const review = await getJournalReview({
  period: 'monthly',
  includeStats: true,
  includeLessons: true,
});
```

## Trade Entry Fields

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| symbol | string | Yes | Trading pair |
| side | 'buy'/'sell' | Yes | Trade direction |
| price | number | Yes | Entry price |
| quantity | number | Yes | Position size |
| strategy | string | Yes | Strategy name |
| rationale | string | Yes | Why you took the trade |
| confidence | number | Yes | 1-10 confidence level |
| marketCondition | string | No | Market context |
| emotions | string | No | Emotional state |
| screenshot | string | No | Chart screenshot path |
| notes | string | No | Additional notes |

## Trade Exit Fields

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| entryId | string | Yes | Reference to entry |
| exitPrice | number | Yes | Exit price |
| exitReason | string | Yes | Why you exited |
| lessonsLearned | string | No | Key takeaways |
| rating | number | No | Trade quality 1-10 |
| wouldRepeat | boolean | No | Would take again? |

## Review Output

```typescript
interface JournalReview {
  period: { start: string; end: string };
  statistics: {
    totalTrades: number;
    winRate: number;
    avgWin: number;
    avgLoss: number;
    profitFactor: number;
    avgConfidence: number;
    avgRating: number;
  };
  byStrategy: {
    [strategy: string]: {
      trades: number;
      winRate: number;
      pnl: number;
    };
  };
  patterns: {
    bestTimeOfDay: string;
    bestDayOfWeek: string;
    emotionalPatterns: string[];
  };
  topLessons: string[];
  improvements: string[];
}
```

## Best Practices

1. **Log immediately** - Record trades right after execution
2. **Be honest** - Include emotions and mistakes
3. **Review regularly** - Weekly and monthly reviews
4. **Look for patterns** - Identify recurring behaviors
5. **Act on insights** - Update strategy based on lessons

## Example: Complete Trade Cycle

```typescript
// Entry
const entryId = await logTradeEntry({
  symbol: 'ETH/USDT',
  side: 'buy',
  price: 2500,
  quantity: 2,
  strategy: 'Support Bounce',
  rationale: 'Price bounced off 200 EMA with hammer candle',
  confidence: 7,
  marketCondition: 'ranging',
  emotions: 'slightly anxious - first trade of the day',
});

// ... time passes ...

// Exit
await logTradeExit({
  entryId,
  exitPrice: 2650,
  exitReason: 'Hit resistance, momentum fading',
  lessonsLearned: 'Should have taken partial profits earlier',
  rating: 7,
  wouldRepeat: true,
});

// Review
const review = await getJournalReview({ period: 'weekly' });
console.log('Win Rate:', review.statistics.winRate);
console.log('Top Lesson:', review.topLessons[0]);
```

## Related Skills
- `data-analysis` - Analyze trades statistically
- `portfolio-analysis` - Portfolio-level insights

