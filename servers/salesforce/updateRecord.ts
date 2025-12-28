/**
 * Salesforce - Update Record
 * 
 * Updates an existing record in Salesforce.
 */

import { callMCPTool } from '../../src/client.js';

export interface UpdateRecordInput {
  /** Type of Salesforce object (Lead, Contact, Account, etc.) */
  objectType: string;
  /** The ID of the record to update */
  recordId: string;
  /** Fields to update with their new values */
  data: Record<string, unknown>;
}

export interface UpdateRecordResponse {
  /** Whether the update was successful */
  success: boolean;
  /** ID of the updated record */
  id: string;
  /** List of fields that were updated */
  updatedFields: string[];
}

/**
 * Update a record in Salesforce
 * 
 * @example
 * ```typescript
 * import * as salesforce from './servers/salesforce';
 * 
 * await salesforce.updateRecord({
 *   objectType: 'Lead',
 *   recordId: '00Q5f000001abcXYZ',
 *   data: { 
 *     Status: 'Qualified',
 *     Notes: 'Contacted via email' 
 *   }
 * });
 * ```
 */
export async function updateRecord(input: UpdateRecordInput): Promise<UpdateRecordResponse> {
  return callMCPTool<UpdateRecordResponse>('salesforce__update_record', input);
}

