/**
 * Google Drive - List Files
 * 
 * Lists files in Google Drive, optionally filtered by folder or query.
 */

import { callMCPTool } from '../../src/client.js';

export interface ListFilesInput {
  /** Folder ID to list files from (optional) */
  folderId?: string;
  /** Search query (optional) */
  query?: string;
}

export interface DriveFile {
  /** File ID */
  id: string;
  /** File name */
  name: string;
  /** File type */
  type: 'document' | 'spreadsheet' | 'folder' | 'image' | 'other';
}

export interface ListFilesResponse {
  /** Array of files */
  files: DriveFile[];
}

/**
 * List files in Google Drive
 * 
 * @example
 * ```typescript
 * import * as gdrive from './servers/google-drive';
 * 
 * const result = await gdrive.listFiles({ query: 'report' });
 * for (const file of result.files) {
 *   console.log(`${file.name} (${file.type})`);
 * }
 * ```
 */
export async function listFiles(input: ListFilesInput = {}): Promise<ListFilesResponse> {
  return callMCPTool<ListFilesResponse>('google_drive__list_files', input);
}

