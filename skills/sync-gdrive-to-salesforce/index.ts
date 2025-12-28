/**
 * Skill: Sync Google Drive to Salesforce
 * 
 * Reads data from a Google Sheet and syncs it to Salesforce records.
 * Supports both creating new records and updating existing ones.
 */

import * as gdrive from '../../servers/google-drive/index.js';
import * as salesforce from '../../servers/salesforce/index.js';

export interface SyncConfig {
  /** Google Sheet ID containing the source data */
  sheetId: string;
  /** Salesforce object type to sync to */
  objectType: string;
  /** Field mapping from sheet columns to Salesforce fields */
  fieldMapping: Record<string, string>;
  /** Column in the sheet that contains Salesforce record IDs (for updates) */
  idColumn?: string;
  /** Whether to create new records for rows without an ID */
  createNew?: boolean;
}

export interface SyncResult {
  /** Number of records updated */
  updated: number;
  /** Number of records created */
  created: number;
  /** Number of records skipped (errors) */
  skipped: number;
  /** Error messages for skipped records */
  errors: string[];
}

/**
 * Sync Google Sheet data to Salesforce
 * 
 * @example
 * ```typescript
 * import { syncGDriveToSalesforce } from './skills/sync-gdrive-to-salesforce';
 * 
 * const result = await syncGDriveToSalesforce({
 *   sheetId: 'leads-sheet-123',
 *   objectType: 'Lead',
 *   fieldMapping: {
 *     'Full Name': 'Name',
 *     'Email Address': 'Email',
 *     'Company': 'Company',
 *     'Phone': 'Phone'
 *   },
 *   idColumn: 'Salesforce ID',
 *   createNew: true
 * });
 * 
 * console.log(`Updated: ${result.updated}, Created: ${result.created}`);
 * ```
 */
export async function syncGDriveToSalesforce(config: SyncConfig): Promise<SyncResult> {
  const { sheetId, objectType, fieldMapping, idColumn, createNew = false } = config;
  
  const result: SyncResult = {
    updated: 0,
    created: 0,
    skipped: 0,
    errors: [],
  };
  
  // Fetch sheet data
  const sheet = await gdrive.getSheet({ sheetId });
  
  for (let i = 0; i < sheet.rows.length; i++) {
    const row = sheet.rows[i];
    
    try {
      // Map sheet columns to Salesforce fields
      const data: Record<string, unknown> = {};
      for (const [sheetColumn, sfField] of Object.entries(fieldMapping)) {
        if (row[sheetColumn] !== undefined && row[sheetColumn] !== null) {
          data[sfField] = row[sheetColumn];
        }
      }
      
      // Check if this is an update or create
      const recordId = idColumn ? row[idColumn] as string : undefined;
      
      if (recordId && recordId.trim()) {
        // Update existing record
        await salesforce.updateRecord({
          objectType,
          recordId: recordId.trim(),
          data,
        });
        result.updated++;
      } else if (createNew) {
        // Create new record
        await salesforce.createRecord({
          objectType,
          data,
        });
        result.created++;
      } else {
        // Skip row without ID when createNew is false
        result.skipped++;
        result.errors.push(`Row ${i + 1}: No Salesforce ID and createNew is false`);
      }
    } catch (error) {
      result.skipped++;
      result.errors.push(`Row ${i + 1}: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }
  
  return result;
}

