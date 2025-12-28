/**
 * Google Drive MCP Server Wrapper
 * 
 * Provides TypeScript interfaces for interacting with Google Drive
 * through the MCP protocol. Agents can import this module to work
 * with Google Drive documents and spreadsheets.
 */

export { getDocument } from './getDocument.js';
export { getSheet } from './getSheet.js';
export { listFiles } from './listFiles.js';

// Re-export types
export type { GetDocumentInput, GetDocumentResponse } from './getDocument.js';
export type { GetSheetInput, GetSheetResponse, SheetRow } from './getSheet.js';
export type { ListFilesInput, ListFilesResponse, DriveFile } from './listFiles.js';

