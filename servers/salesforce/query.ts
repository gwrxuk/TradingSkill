/**
 * Salesforce - Query
 * 
 * Executes a SOQL query against Salesforce.
 */

import { callMCPTool } from '../../src/client.js';

export interface QueryInput {
  /** SOQL query string */
  query: string;
}

export interface SalesforceRecord {
  /** Record ID */
  Id: string;
  /** Record name (if available) */
  Name?: string;
  /** Additional fields based on query */
  [key: string]: unknown;
}

export interface QueryResponse {
  /** Array of matching records */
  records: SalesforceRecord[];
  /** Total number of records matching the query */
  totalSize: number;
}

/**
 * Execute a SOQL query in Salesforce
 * 
 * @example
 * ```typescript
 * import * as salesforce from './servers/salesforce';
 * 
 * const result = await salesforce.query({
 *   query: 'SELECT Id, Name, Email FROM Lead WHERE Status = \'Open\' LIMIT 100'
 * });
 * 
 * console.log(`Found ${result.totalSize} leads`);
 * for (const lead of result.records) {
 *   console.log(`${lead.Name}: ${lead.Email}`);
 * }
 * ```
 */
export async function query(input: QueryInput): Promise<QueryResponse> {
  return callMCPTool<QueryResponse>('salesforce__query', input);
}

