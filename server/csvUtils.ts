/**
 * Optimized CSV parsing utilities
 * Replaces duplicate manual CSV parsing logic across multiple import endpoints
 */

export interface ParsedCSVRow {
  values: string[];
  lineNumber: number;
}

export interface CSVParseResult {
  rows: ParsedCSVRow[];
  errors: string[];
}

/**
 * Efficient CSV parser that handles quoted fields and escapes
 * Replaces manual character-by-character parsing with optimized logic
 */
export function parseCSV(csvContent: string, hasHeader = true): CSVParseResult {
  const lines = csvContent.split('\n').filter(line => line.trim());
  const rows: ParsedCSVRow[] = [];
  const errors: string[] = [];
  
  if (lines.length < (hasHeader ? 2 : 1)) {
    errors.push('CSV file must have at least one data row');
    return { rows, errors };
  }

  const startIndex = hasHeader ? 1 : 0;
  
  for (let i = startIndex; i < lines.length; i++) {
    try {
      const line = lines[i].trim();
      if (!line) continue;

      const values = parseCSVLine(line);
      rows.push({
        values: values.map(v => v.replace(/^["']|["']$/g, '')), // Clean quotes
        lineNumber: i + 1
      });
    } catch (error) {
      errors.push(`Line ${i + 1}: ${error instanceof Error ? error.message : 'Parse error'}`);
    }
  }

  return { rows, errors };
}

/**
 * Optimized single line CSV parser
 */
function parseCSVLine(line: string): string[] {
  const values: string[] = [];
  let current = '';
  let inQuotes = false;
  let i = 0;
  
  while (i < line.length) {
    const char = line[i];
    
    if (char === '"') {
      // Handle escaped quotes
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 2;
        continue;
      }
      inQuotes = !inQuotes;
    } else if (char === ',' && !inQuotes) {
      values.push(current.trim());
      current = '';
    } else {
      current += char;
    }
    i++;
  }
  
  values.push(current.trim());
  return values;
}

/**
 * Batch processing utility for mass imports
 * Processes records in batches to improve performance and reduce memory usage
 */
export async function processBatch<T, R>(
  items: T[],
  processor: (batch: T[]) => Promise<R[]>,
  batchSize = 100,
  onProgress?: (processed: number, total: number) => void
): Promise<{ results: R[]; errors: string[] }> {
  const results: R[] = [];
  const errors: string[] = [];
  
  for (let i = 0; i < items.length; i += batchSize) {
    const batch = items.slice(i, i + batchSize);
    
    try {
      const batchResults = await processor(batch);
      results.push(...batchResults);
      
      if (onProgress) {
        onProgress(Math.min(i + batchSize, items.length), items.length);
      }
    } catch (error) {
      const errorMsg = `Batch ${Math.floor(i / batchSize) + 1}: ${error instanceof Error ? error.message : 'Unknown error'}`;
      errors.push(errorMsg);
    }
  }
  
  return { results, errors };
}

/**
 * Create lookup maps for efficient foreign key resolution
 * Replaces repeated database queries inside loops
 */
export function createLookupMap<T extends { id: string; name: string }>(
  items: T[],
  keyField: keyof T = 'name'
): Map<string, string> {
  const map = new Map<string, string>();
  items.forEach(item => {
    const key = String(item[keyField]).toLowerCase();
    map.set(key, item.id);
  });
  return map;
}