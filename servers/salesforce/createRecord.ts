/**
 * Salesforce - Create Record
 * 
 * Creates a new record in Salesforce.
 */

import { callMCPTool } from '../../src/client.js';

export interface CreateRecordInput {
  /** Type of Salesforce object (Lead, Contact, Account, etc.) */
  objectType: string;
  /** Record data */
  data: Record<string, unknown>;
}

export interface CreateRecordResponse {
  /** Whether the creation was successful */
  success: boolean;
  /** ID of the newly created record */
  id: string;
}

/**
 * Create a new record in Salesforce
 * 
 * @example
 * ```typescript
 * import * as salesforce from './servers/salesforce';
 * 
 * const result = await salesforce.createRecord({
 *   objectType: 'Lead',
 *   data: {
 *     FirstName: 'John',
 *     LastName: 'Doe',
 *     Company: 'Acme Corp',
 *     Email: 'john.doe@acme.com'
 *   }
 * });
 * 
 * console.log(`Created lead with ID: ${result.id}`);
 * ```
 */
export async function createRecord(input: CreateRecordInput): Promise<CreateRecordResponse> {
  return callMCPTool<CreateRecordResponse>('salesforce__create_record', input);
}

