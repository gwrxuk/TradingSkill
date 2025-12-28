/**
 * Google Drive - Get Sheet
 * 
 * Retrieves data from a Google Spreadsheet.
 */

import { callMCPTool } from '../../src/client.js';

export interface GetSheetInput {
  /** The ID of the spreadsheet */
  sheetId: string;
  /** Cell range to retrieve (e.g., 'A1:D100') */
  range?: string;
}

export interface SheetRow {
  [key: string]: string | number | boolean | null;
}

export interface GetSheetResponse {
  /** Array of row data */
  rows: SheetRow[];
  /** Title of the sheet */
  sheetTitle: string;
}

/**
 * Read data from a Google Spreadsheet
 * 
 * @example
 * ```typescript
 * import * as gdrive from './servers/google-drive';
 * 
 * const sheet = await gdrive.getSheet({ sheetId: 'abc123' });
 * const pendingRows = sheet.rows.filter(row => row.status === 'pending');
 * console.log(`Found ${pendingRows.length} pending items`);
 * ```
 */
export async function getSheet(input: GetSheetInput): Promise<GetSheetResponse> {
  return callMCPTool<GetSheetResponse>('google_drive__get_sheet', input);
}

