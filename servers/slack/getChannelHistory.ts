/**
 * Slack - Get Channel History
 * 
 * Retrieves message history from a Slack channel.
 */

import { callMCPTool } from '../../src/client.js';

export interface GetChannelHistoryInput {
  /** Slack channel ID */
  channel: string;
  /** Number of messages to retrieve (default: 100) */
  limit?: number;
}

export interface SlackMessage {
  /** Message text */
  text: string;
  /** User ID who sent the message */
  user: string;
  /** Timestamp of the message */
  ts: string;
}

export interface GetChannelHistoryResponse {
  /** Array of messages */
  messages: SlackMessage[];
}

/**
 * Get message history from a Slack channel
 * 
 * @example
 * ```typescript
 * import * as slack from './servers/slack';
 * 
 * // Wait for a deployment notification
 * let found = false;
 * while (!found) {
 *   const messages = await slack.getChannelHistory({ channel: 'C123456' });
 *   found = messages.messages.some(m => m.text.includes('deployment complete'));
 *   if (!found) await new Promise(r => setTimeout(r, 5000));
 * }
 * console.log('Deployment notification received');
 * ```
 */
export async function getChannelHistory(input: GetChannelHistoryInput): Promise<GetChannelHistoryResponse> {
  return callMCPTool<GetChannelHistoryResponse>('slack__get_channel_history', input);
}

