/**
 * Slack - Post Message
 * 
 * Posts a message to a Slack channel.
 */

import { callMCPTool } from '../../src/client.js';

export interface PostMessageInput {
  /** Slack channel ID */
  channel: string;
  /** Message text to post */
  text: string;
}

export interface PostMessageResponse {
  /** Whether the message was posted successfully */
  ok: boolean;
  /** Timestamp of the posted message */
  ts: string;
}

/**
 * Post a message to a Slack channel
 * 
 * @example
 * ```typescript
 * import * as slack from './servers/slack';
 * 
 * await slack.postMessage({
 *   channel: 'C123456',
 *   text: 'Build completed successfully! 🚀'
 * });
 * ```
 */
export async function postMessage(input: PostMessageInput): Promise<PostMessageResponse> {
  return callMCPTool<PostMessageResponse>('slack__post_message', input);
}

