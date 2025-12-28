/**
 * Slack MCP Server Wrapper
 * 
 * Provides TypeScript interfaces for interacting with Slack
 * through the MCP protocol. Agents can import this module to
 * read and post messages in Slack channels.
 */

export { getChannelHistory } from './getChannelHistory.js';
export { postMessage } from './postMessage.js';

// Re-export types
export type { GetChannelHistoryInput, GetChannelHistoryResponse, SlackMessage } from './getChannelHistory.js';
export type { PostMessageInput, PostMessageResponse } from './postMessage.js';

