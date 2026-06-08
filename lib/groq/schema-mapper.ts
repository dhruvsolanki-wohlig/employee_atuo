import Groq from 'groq-sdk';
import { RawSheet, CanonicalEmployee, SchemaMapping } from '@/lib/types';
import { SCHEMA_MAPPER_SYSTEM_PROMPT, buildSchemaMapperUserPrompt } from './prompts';

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

/**
 * Send headers + sample rows to Groq and receive a canonical field → column header mapping.
 * Then apply that mapping to all rows to produce CanonicalEmployee[].
 */
export async function mapToCanonicalSchema(sheet: RawSheet): Promise<{
  employees: CanonicalEmployee[];
  mapping: SchemaMapping;
  confidence: number;
}> {
  // Step 1: Ask Groq for the column mapping
  console.log(`\n[OCR/LLM Extraction] ---------------------------------------------`);
  console.log(`[OCR/LLM Extraction] Extracting data from sheet "${sheet.sheetName}"`);
  console.log(`[OCR/LLM Extraction] Available Excel Headers: [${sheet.headers.join(', ')}]`);
  console.log(`[OCR/LLM Extraction] Calling Groq API (llama-3.3-70b-versatile) to map to Canonical Schema...`);

  const mappingResponse = await groq.chat.completions.create({
    model: 'llama-3.3-70b-versatile',
    temperature: 0,
    response_format: { type: 'json_object' },
    messages: [
      { role: 'system', content: SCHEMA_MAPPER_SYSTEM_PROMPT },
      {
        role: 'user',
        content: buildSchemaMapperUserPrompt(
          sheet.headers,
          sheet.rows.slice(0, 10)
        ),
      },
    ],
  });

  const rawMapping = JSON.parse(
    mappingResponse.choices[0].message.content ?? '{}'
  ) as SchemaMapping;

  // Step 2: Score mapping confidence
  const confidence = scoreMappingConfidence(rawMapping);
  
  console.log(`[OCR/LLM Extraction] Groq Mapping Complete (Confidence: ${confidence}%)`);
  console.log(`[OCR/LLM Extraction] Mapped Fields:`);
  Object.entries(rawMapping).forEach(([key, val]) => {
    if (val) console.log(`   - ${key.padEnd(16)} -> "${val}"`);
  });
  console.log(`[OCR/LLM Extraction] ---------------------------------------------\n`);

  // Step 3: Apply mapping to all rows
  const employees = sheet.rows.map((row, idx) => {
    const get = (field: string | null): unknown =>
      field ? row[field] : undefined;

    const canonical: CanonicalEmployee = {
      id: String(get(rawMapping.id) ?? idx + 1),
      name: String(get(rawMapping.name) ?? 'Unknown'),
      employeeType: normaliseEmployeeType(
        String(get(rawMapping.employeeType) ?? '')
      ),
      allocationStatus: normaliseAllocation(
        String(get(rawMapping.allocationStatus) ?? '')
      ),
      manager: get(rawMapping.manager)
        ? String(get(rawMapping.manager))
        : null,
      project: get(rawMapping.project)
        ? String(get(rawMapping.project))
        : null,
      location: get(rawMapping.location)
        ? String(get(rawMapping.location))
        : null,
      department: get(rawMapping.department)
        ? String(get(rawMapping.department))
        : null,
      role: get(rawMapping.role) ? String(get(rawMapping.role)) : null,
      reportingDate: get(rawMapping.reportingDate)
        ? String(get(rawMapping.reportingDate))
        : null,
      _raw: row,
    };

    return canonical;
  });

  return { employees, mapping: rawMapping, confidence };
}

/**
 * Normalise raw employee type values to canonical enum.
 */
function normaliseEmployeeType(
  raw: string
): CanonicalEmployee['employeeType'] {
  const v = raw.toLowerCase().trim();
  if (v === 'null' || v === 'undefined' || v === '') return 'Unknown';
  if (v.includes('internal') || v.includes('perm') || v.includes('full'))
    return 'Internal';
  if (v.includes('retainer') || v.includes('contract'))
    return 'Retainer';
  if (v.includes('project') || v.includes('vendor')) return 'Project';
  return 'Unknown';
}

/**
 * Normalise raw allocation status values to canonical enum.
 */
function normaliseAllocation(
  raw: string
): CanonicalEmployee['allocationStatus'] {
  const v = raw.toLowerCase().trim();
  if (
    v.includes('unalloc') ||
    v === '' ||
    v === 'none' ||
    v === 'null' ||
    v === 'undefined' ||
    v === 'bench'
  )
    return 'Unallocated';
  if (
    v.includes('alloc') ||
    v.includes('assign') ||
    v.includes('active') ||
    v.includes('project') ||
    v.includes('engaged')
  )
    return 'Allocated';
  return 'Unknown';
}

/**
 * Score the quality of the Groq schema mapping.
 * Returns 0–100. Used to warn users about potentially poor mappings.
 */
export function scoreMappingConfidence(
  mapping: SchemaMapping
): number {
  const criticalFields: (keyof SchemaMapping)[] = [
    'name',
    'employeeType',
    'allocationStatus',
  ];
  const usefulFields: (keyof SchemaMapping)[] = [
    'manager',
    'project',
    'location',
  ];

  const criticalScore =
    criticalFields.filter((f) => mapping[f] !== null).length /
    criticalFields.length;
  const usefulScore =
    usefulFields.filter((f) => mapping[f] !== null).length /
    usefulFields.length;

  return Math.round((criticalScore * 0.7 + usefulScore * 0.3) * 100);
}
