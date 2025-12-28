/**
 * Skill: Save Sheet as CSV
 * 
 * Downloads a Google Sheet and saves it as a CSV file in the workspace.
 * This is a reusable skill that agents can call to export spreadsheet data.
 */

import * as fs from 'fs/promises';
import * as path from 'path';
import * as gdrive from '../../servers/google-drive/index.js';

export interface SaveSheetAsCsvInput {
  /** The Google Sheet ID to export */
  sheetId: string;
  /** Optional filename (without extension) */
  filename?: string;
  /** Optional output directory (relative to workspace) */
  outputDir?: string;
}

export interface SaveSheetAsCsvResult {
  /** Path to the saved CSV file */
  filePath: string;
  /** Number of rows exported */
  rowCount: number;
  /** Column headers */
  headers: string[];
}

/**
 * Save a Google Sheet as a CSV file
 */
export async function saveSheetAsCsv(input: SaveSheetAsCsvInput): Promise<SaveSheetAsCsvResult> {
  const { sheetId, filename, outputDir = 'workspace' } = input;
  
  // Fetch the sheet data
  const sheet = await gdrive.getSheet({ sheetId });
  
  // Get headers from first row (or use keys from first data object)
  const headers = sheet.rows.length > 0 ? Object.keys(sheet.rows[0]) : [];
  
  // Convert to CSV format
  const csvLines: string[] = [];
  
  // Add header row
  csvLines.push(headers.map(h => escapeCSV(h)).join(','));
  
  // Add data rows
  for (const row of sheet.rows) {
    const values = headers.map(h => escapeCSV(String(row[h] ?? '')));
    csvLines.push(values.join(','));
  }
  
  const csvContent = csvLines.join('\n');
  
  // Determine output path
  const outputFilename = filename || `sheet-${sheetId}`;
  const filePath = path.join(outputDir, `${outputFilename}.csv`);
  
  // Ensure directory exists
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  
  // Write file
  await fs.writeFile(filePath, csvContent, 'utf-8');
  
  return {
    filePath,
    rowCount: sheet.rows.length,
    headers,
  };
}

/**
 * Escape a value for CSV format
 */
function escapeCSV(value: string): string {
  if (value.includes(',') || value.includes('"') || value.includes('\n')) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

