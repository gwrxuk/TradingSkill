/**
 * Google Drive - Get Document
 * 
 * Retrieves a document from Google Drive by ID.
 */

import { callMCPTool } from '../../src/client.js';

export interface GetDocumentInput {
  /** The ID of the document to retrieve */
  documentId: string;
  /** Specific fields to return (optional) */
  fields?: string;
}

export interface GetDocumentResponse {
  /** The document content */
  content: string;
  /** Document title */
  title: string;
  /** MIME type of the document */
  mimeType: string;
  /** Last modified timestamp */
  modifiedTime: string;
}

/**
 * Read a document from Google Drive
 * 
 * @example
 * ```typescript
 * import * as gdrive from './servers/google-drive';
 * 
 * const doc = await gdrive.getDocument({ documentId: 'abc123' });
 * console.log(doc.content);
 * ```
 */
export async function getDocument(input: GetDocumentInput): Promise<GetDocumentResponse> {
  return callMCPTool<GetDocumentResponse>('google_drive__get_document', input);
}

