# Skill: Save Sheet as CSV

## Purpose
Downloads a Google Spreadsheet and saves it as a CSV file in the workspace for further processing or data analysis.

## When to Use
- When you need to export Google Sheet data for local processing
- When preparing data for import into other systems
- When creating backups of spreadsheet data
- When needing to filter or transform spreadsheet data locally

## Usage

```typescript
import { saveSheetAsCsv } from './skills/save-sheet-as-csv';

const result = await saveSheetAsCsv({
  sheetId: 'your-google-sheet-id',
  filename: 'my-export',      // Optional: defaults to sheet-{id}
  outputDir: 'workspace/data' // Optional: defaults to workspace
});

console.log(`Saved ${result.rowCount} rows to ${result.filePath}`);
console.log(`Columns: ${result.headers.join(', ')}`);
```

## Input Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| sheetId | string | Yes | The Google Sheet ID to export |
| filename | string | No | Output filename without extension |
| outputDir | string | No | Output directory path |

## Output

```typescript
interface SaveSheetAsCsvResult {
  filePath: string;   // Full path to the saved file
  rowCount: number;   // Number of data rows exported
  headers: string[];  // Column headers
}
```

## Example Workflow

```typescript
// Export sales data and filter for pending orders
import { saveSheetAsCsv } from './skills/save-sheet-as-csv';
import * as fs from 'fs/promises';

// Save the sheet
const result = await saveSheetAsCsv({ 
  sheetId: 'sales-data-123',
  filename: 'sales-export'
});

// Read and process the CSV
const csvData = await fs.readFile(result.filePath, 'utf-8');
const lines = csvData.split('\n');
const pending = lines.filter(line => line.includes('pending'));

console.log(`Found ${pending.length} pending orders`);
```

## Notes
- The skill automatically creates the output directory if it doesn't exist
- CSV values are properly escaped (quotes, commas, newlines)
- The first row from the sheet becomes the CSV header

