/**
 * Salesforce MCP Server Wrapper
 * 
 * Provides TypeScript interfaces for interacting with Salesforce
 * through the MCP protocol. Agents can import this module to work
 * with Salesforce records and data.
 */

export { updateRecord } from './updateRecord.js';
export { query } from './query.js';
export { createRecord } from './createRecord.js';

// Re-export types
export type { UpdateRecordInput, UpdateRecordResponse } from './updateRecord.js';
export type { QueryInput, QueryResponse, SalesforceRecord } from './query.js';
export type { CreateRecordInput, CreateRecordResponse } from './createRecord.js';

