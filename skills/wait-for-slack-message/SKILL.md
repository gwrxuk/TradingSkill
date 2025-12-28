# Skill: Wait for Slack Message

## Purpose
Polls a Slack channel until a specific message pattern is found, enabling automation that depends on Slack notifications.

## When to Use
- Waiting for deployment completion notifications
- Waiting for approval messages
- Monitoring for error alerts
- Coordinating multi-step workflows via Slack

## Usage

```typescript
import { waitForSlackMessage } from './skills/wait-for-slack-message';

const result = await waitForSlackMessage({
  channel: 'C123456',
  pattern: 'deployment complete',
  pollInterval: 5000,  // Optional: check every 5 seconds
  timeout: 600000      // Optional: wait up to 10 minutes
});

if (result.found) {
  console.log('Message found!');
  console.log(`Content: ${result.message?.text}`);
} else {
  console.log('Timeout waiting for message');
}
```

## Configuration

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| channel | string | Yes | - | Slack channel ID to monitor |
| pattern | string | Yes | - | Text pattern to match |
| useRegex | boolean | No | false | Use regex pattern matching |
| pollInterval | number | No | 5000 | Poll interval in ms |
| timeout | number | No | 300000 | Max wait time in ms |

## Output

```typescript
interface WaitForMessageResult {
  found: boolean;          // Whether message was found
  message?: SlackMessage;  // The matching message
  waitTime: number;        // Total time waited (ms)
  attempts: number;        // Number of poll attempts
}
```

## Examples

### Wait for deployment
```typescript
const result = await waitForSlackMessage({
  channel: 'deployments',
  pattern: 'successfully deployed'
});
```

### Wait for approval with regex
```typescript
const result = await waitForSlackMessage({
  channel: 'approvals',
  pattern: '^(approved|rejected):',
  useRegex: true,
  timeout: 3600000 // 1 hour
});
```

### Quick check (short timeout)
```typescript
const result = await waitForSlackMessage({
  channel: 'alerts',
  pattern: 'CRITICAL',
  pollInterval: 1000,
  timeout: 10000
});
```

## Context Efficiency
This skill is more efficient than having the agent repeatedly call `getChannelHistory` in a loop, as the polling logic executes in the code environment without consuming model context tokens for each iteration.

