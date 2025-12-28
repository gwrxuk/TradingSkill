# Skill: Sync Google Drive to Salesforce

## Purpose
Synchronizes data from a Google Spreadsheet to Salesforce records, supporting both updates to existing records and creation of new ones.

## When to Use
- Bulk importing leads or contacts from spreadsheets
- Updating Salesforce records from external data sources
- Migrating data from spreadsheet-based workflows to Salesforce
- Periodic sync of data between Google Sheets and Salesforce

## Usage

```typescript
import { syncGDriveToSalesforce } from './skills/sync-gdrive-to-salesforce';

const result = await syncGDriveToSalesforce({
  sheetId: 'your-sheet-id',
  objectType: 'Lead',
  fieldMapping: {
    'Full Name': 'Name',
    'Email Address': 'Email',
    'Company': 'Company',
    'Phone Number': 'Phone'
  },
  idColumn: 'Salesforce ID',  // Optional
  createNew: true              // Optional
});

console.log(`Updated: ${result.updated}`);
console.log(`Created: ${result.created}`);
console.log(`Skipped: ${result.skipped}`);
```

## Configuration

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| sheetId | string | Yes | Google Sheet ID with source data |
| objectType | string | Yes | Salesforce object type (Lead, Contact, etc.) |
| fieldMapping | object | Yes | Maps sheet columns → Salesforce fields |
| idColumn | string | No | Column containing Salesforce record IDs |
| createNew | boolean | No | Create records for rows without IDs |

## Output

```typescript
interface SyncResult {
  updated: number;   // Records updated
  created: number;   // Records created
  skipped: number;   // Records skipped
  errors: string[];  // Error messages
}
```

## Field Mapping Example

For a sheet with these columns:
- Full Name
- Email Address
- Company
- Phone Number
- Salesforce ID (for existing records)

Configure the mapping as:
```typescript
fieldMapping: {
  'Full Name': 'Name',
  'Email Address': 'Email',
  'Company': 'Company',
  'Phone Number': 'Phone'
}
```

## Privacy Considerations
When tokenization is enabled, PII in the sheet data will be tokenized before reaching the model but will be properly detokenized when sent to Salesforce.

