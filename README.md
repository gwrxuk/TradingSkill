# MCP Crypto Trading System

An automatic cryptocurrency trading system built on the Model Context Protocol (MCP) framework. This system enables AI agents to interact with trading tools efficiently through code execution, reducing token consumption while providing sophisticated trading capabilities.

## 🌟 Features

- **Automatic Trading**: Execute trades automatically based on technical analysis signals
- **Multiple Strategies**: MA Crossover, RSI, MACD, Bollinger Bands, and combined multi-indicator strategies
- **Risk Management**: Stop-loss, take-profit, position sizing, and trailing stops
- **CSV Transaction Logging**: Complete trade history saved to CSV for analysis
- **Paper Trading Mode**: Test strategies safely without risking real money
- **Docker Support**: Easy deployment with Docker containers
- **MCP Integration**: Efficient tool interaction through code execution

## 🏗️ Architecture

```
Skills/
├── src/
│   ├── client.ts              # MCP client core functionality
│   ├── index.ts               # Main entry point
│   ├── run-trading.ts         # Trading system runner
│   ├── trading/
│   │   ├── indicators.ts      # Technical indicators (SMA, EMA, RSI, MACD, etc.)
│   │   ├── signals.ts         # Trading signal generators
│   │   ├── strategies.ts      # Trading strategies & position sizing
│   │   ├── executor.ts        # Automatic trading executor
│   │   ├── logger.ts          # CSV transaction logging
│   │   └── index.ts           # Trading module exports
│   └── utils/
│       ├── logger.ts          # Logging utility
│       └── tokenizer.ts       # PII tokenization
├── servers/
│   ├── crypto-exchange/       # Cryptocurrency exchange MCP wrapper
│   ├── google-drive/          # Google Drive MCP wrapper
│   ├── salesforce/            # Salesforce MCP wrapper
│   └── slack/                 # Slack MCP wrapper
├── skills/
│   ├── save-sheet-as-csv/     # Export Google Sheets to CSV
│   ├── sync-gdrive-to-salesforce/  # Sync data between services
│   └── wait-for-slack-message/     # Wait for Slack notifications
├── workspace/                 # Working directory for state/logs
├── Dockerfile                 # Docker image definition
├── docker-compose.yml         # Docker orchestration
├── package.json               # Node.js dependencies
└── tsconfig.json              # TypeScript configuration
```

## 🚀 Quick Start

### Prerequisites

- Docker and Docker Compose
- Node.js 20+ (for local development)

### 1. Clone and Configure

```bash
# Clone the repository
cd Skills

# Copy environment configuration
cp .env.example .env

# Edit .env with your settings
```

### 2. Build with Docker

```bash
# Build the Docker image
docker-compose build

# Start the trading system
docker-compose up mcp-executor
```

### 3. Run Locally (Development)

```bash
# Install dependencies
npm install

# Build TypeScript
npm run build

# Run in paper trading mode
npm run trade
```

## 📊 Trading Strategies

### Available Strategies

| Strategy | Description | Signals |
|----------|-------------|---------|
| MA Crossover | Fast/slow EMA crossover | Buy on bullish cross, sell on bearish |
| RSI | Relative Strength Index | Buy on oversold bounce, sell on overbought |
| MACD | Moving Average Convergence/Divergence | Buy/sell on signal line crossovers |
| Bollinger Bands | Price volatility bands | Buy at lower band, sell at upper band |
| Combined | Multi-indicator consensus | Aggregates all signals with weighting |

### Configuration

Edit `.env` or pass configuration to the executor:

```typescript
import { startAutoTrading } from './src/trading';

const executor = await startAutoTrading({
  symbols: ['BTC/USDT', 'ETH/USDT', 'SOL/USDT'],
  interval: 60000,           // Check every minute
  paperTrading: true,        // Simulation mode
  maxPositions: 3,           // Max concurrent positions
  strategy: {
    basePositionSize: 100,   // $100 per trade
    maxPositionSize: 1000,   // Max $1000 per trade
    stopLossPercent: 0.02,   // 2% stop loss
    takeProfitPercent: 0.04, // 4% take profit
    minConfidence: 0.6,      // 60% minimum confidence
    minStrength: 'moderate', // Minimum signal strength
  },
});
```

## 📈 Transaction Logging

All trades are automatically logged to a CSV file:

```csv
Timestamp,Symbol,Action,Price,Quantity,Value,Fee,Order ID,Status,Signal Type,Signal Strength,Signal Confidence,Reason,Stop Loss,Take Profit,PnL,PnL %,Portfolio Value
2024-01-15T10:30:00Z,BTC/USDT,BUY,42500.00,0.0024,100.00,0.10,ORD123,FILLED,buy,strong,0.75,"Bullish MA crossover",41650.00,44200.00,0,0,149250.00
```

### Reading Transaction Data

```typescript
import { TransactionLogger } from './src/trading/logger';

const logger = new TransactionLogger('workspace/transactions.csv');

// Get statistics
const stats = await logger.getStatistics();
console.log(`Win Rate: ${stats.winRate}%`);
console.log(`Total PnL: $${stats.totalPnL}`);

// Export filtered data
await logger.exportFiltered('workspace/btc-only.csv', {
  symbol: 'BTC/USDT',
  startDate: new Date('2024-01-01'),
});
```

## 🔧 Technical Indicators

Available indicators in `src/trading/indicators.ts`:

```typescript
import { sma, ema, rsi, macd, bollingerBands, atr, stochastic, vwap } from './src/trading';

// Simple Moving Average
const sma20 = sma(closes, 20);

// Exponential Moving Average
const ema9 = ema(closes, 9);

// RSI
const rsiValues = rsi(closes, 14);

// MACD
const { macd, signal, histogram } = macd(closes, 12, 26, 9);

// Bollinger Bands
const { upper, middle, lower } = bollingerBands(closes, 20, 2);
```

## 🐳 Docker Commands

```bash
# Build image
docker-compose build

# Start trading system
docker-compose up mcp-executor

# Run in background
docker-compose up -d mcp-executor

# View logs
docker-compose logs -f mcp-executor

# Stop
docker-compose down

# Run with Redis (for caching)
docker-compose up mcp-executor redis

# Execute a single trading cycle
docker-compose run mcp-executor npm run trade
```

## 🔒 Security

- **Paper Trading**: Always start with paper trading mode enabled
- **API Keys**: Never commit `.env` files with real API keys
- **PII Tokenization**: Enable tokenization for privacy-preserving operations
- **Docker Sandboxing**: Runs in isolated container with resource limits

## 📝 MCP Framework

This project implements the MCP code execution pattern for efficient agent-tool interaction:

1. **Tool Discovery**: Agents explore the `servers/` directory to find available tools
2. **On-Demand Loading**: Only required tool definitions are loaded
3. **Code Execution**: Agents write TypeScript code to interact with tools
4. **Context Efficiency**: Intermediate results stay in execution environment

Example agent interaction:

```typescript
// Agent-generated code
import * as exchange from './servers/crypto-exchange';

// Get price and make decision
const { ticker } = await exchange.getPrice({ symbol: 'BTC/USDT' });

if (ticker.change24h > 5) {
  await exchange.placeOrder({
    symbol: 'BTC/USDT',
    side: 'buy',
    type: 'market',
    quantity: 0.01
  });
}
```

## 📄 License

MIT License

## ⚠️ Disclaimer

This software is for educational purposes only. Cryptocurrency trading involves significant risk. Always do your own research and never trade with money you cannot afford to lose.

