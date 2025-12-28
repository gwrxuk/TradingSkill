/**
 * Skill: Wait for Slack Message
 * 
 * Polls a Slack channel until a specific message pattern is found.
 * Useful for waiting on deployment notifications, approval messages, etc.
 */

import * as slack from '../../servers/slack/index.js';

export interface WaitForMessageConfig {
  /** Slack channel ID to monitor */
  channel: string;
  /** Text pattern to wait for (substring match) */
  pattern: string;
  /** Optional: Use regex pattern instead of substring */
  useRegex?: boolean;
  /** Poll interval in milliseconds (default: 5000) */
  pollInterval?: number;
  /** Maximum wait time in milliseconds (default: 300000 = 5 minutes) */
  timeout?: number;
}

export interface WaitForMessageResult {
  /** Whether the message was found */
  found: boolean;
  /** The matching message (if found) */
  message?: slack.SlackMessage;
  /** Total time waited in milliseconds */
  waitTime: number;
  /** Number of poll attempts */
  attempts: number;
}

/**
 * Wait for a specific message to appear in a Slack channel
 * 
 * @example
 * ```typescript
 * import { waitForSlackMessage } from './skills/wait-for-slack-message';
 * 
 * // Wait for deployment completion
 * const result = await waitForSlackMessage({
 *   channel: 'C123456',
 *   pattern: 'deployment complete',
 *   timeout: 600000 // 10 minutes
 * });
 * 
 * if (result.found) {
 *   console.log('Deployment notification received!');
 *   console.log(`Message: ${result.message?.text}`);
 * } else {
 *   console.log('Timeout waiting for deployment');
 * }
 * ```
 */
export async function waitForSlackMessage(config: WaitForMessageConfig): Promise<WaitForMessageResult> {
  const {
    channel,
    pattern,
    useRegex = false,
    pollInterval = 5000,
    timeout = 300000,
  } = config;
  
  const startTime = Date.now();
  let attempts = 0;
  
  const matcher = useRegex
    ? (text: string) => new RegExp(pattern).test(text)
    : (text: string) => text.includes(pattern);
  
  while (Date.now() - startTime < timeout) {
    attempts++;
    
    try {
      const history = await slack.getChannelHistory({ channel });
      
      const matchingMessage = history.messages.find(msg => matcher(msg.text));
      
      if (matchingMessage) {
        return {
          found: true,
          message: matchingMessage,
          waitTime: Date.now() - startTime,
          attempts,
        };
      }
    } catch (error) {
      // Log error but continue polling
      console.error(`Poll attempt ${attempts} failed:`, error);
    }
    
    // Wait before next poll
    await new Promise(resolve => setTimeout(resolve, pollInterval));
  }
  
  // Timeout reached
  return {
    found: false,
    waitTime: Date.now() - startTime,
    attempts,
  };
}

