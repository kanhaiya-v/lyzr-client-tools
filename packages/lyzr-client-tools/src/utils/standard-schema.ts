import type { StandardSchemaV1 } from '@standard-schema/spec';

export type JsonSchemaObject = Record<string, unknown>;

export type SchemaToJsonSchemaOptions = {
  /** JSON Schema draft target for the Standard JSON Schema path. */
  target?: string;
};

type StandardJsonSchemaCapable = {
  '~standard': {
    jsonSchema: { input: (opts: { target: string }) => JsonSchemaObject };
  };
};

/** Detector: schema natively exposes Standard JSON Schema V1. */
function hasStandardJsonSchema(
  schema: unknown,
): schema is StandardJsonSchemaCapable {
  const std = (
    schema as { '~standard'?: { jsonSchema?: { input?: unknown } } }
  )?.['~standard'];
  return typeof std?.jsonSchema?.input === 'function';
}

/**
 * Convert any self-describing Standard Schema into a plain JSON Schema object.
 * Tries, in order:
 *   1. native Standard JSON Schema (`~standard.jsonSchema`) — ArkType v2+, Valibot v1+
 *   2. Zod v4 native `.toJSONSchema()`
 *   3. throw — the schema library doesn't emit JSON Schema on its own
 */
export function schemaToJsonSchema(
  schema: StandardSchemaV1,
  options?: SchemaToJsonSchemaOptions,
): JsonSchemaObject {
  // Step 1 — native Standard JSON Schema V1
  if (hasStandardJsonSchema(schema)) {
    return schema['~standard'].jsonSchema.input({
      target: options?.target ?? 'draft-07',
    });
  }

  // Step 2 — Zod v4 native
  const maybeZod4 = schema as { toJSONSchema?: () => JsonSchemaObject };
  if (typeof maybeZod4.toJSONSchema === 'function') {
    return maybeZod4.toJSONSchema();
  }

  // Step 3 — unsupported (e.g. Zod v3, which can't emit JSON Schema itself)
  const vendor = schema['~standard'].vendor;
  throw new Error(
    `Cannot convert schema to JSON Schema (vendor: "${vendor}"). ` +
      `Use a schema library that emits JSON Schema natively ` +
      `(Zod 4+, Valibot v1+, or ArkType v2+).`,
  );
}

const EMPTY_PARAMETERS: JsonSchemaObject = { type: 'object', properties: {} };

/** Recursively remove `additionalProperties` from a JSON Schema tree. */
function stripAdditionalProperties(node: unknown): void {
  if (!node || typeof node !== 'object') return;
  if (Array.isArray(node)) {
    node.forEach(stripAdditionalProperties);
    return;
  }
  const obj = node as Record<string, unknown>;
  delete obj.additionalProperties;
  for (const value of Object.values(obj)) stripAdditionalProperties(value);
}

/**
 * Produce the final OpenAI-format `parameters` object for a tool: convert the
 * schema, drop `$schema`, guarantee `type: "object"` + `properties`, and remove
 * `additionalProperties` recursively. Returns an empty object schema when the
 * tool has no parameters.
 */
export function toToolParameters(
  schema: StandardSchemaV1 | undefined,
): JsonSchemaObject {
  if (!schema) return { ...EMPTY_PARAMETERS };

  const raw = schemaToJsonSchema(schema);
  if (!raw || typeof raw !== 'object') return { ...EMPTY_PARAMETERS };

  const { $schema: _schema, ...rest } = raw as JsonSchemaObject;
  const result: JsonSchemaObject = { ...rest };

  if (typeof result.type !== 'string') result.type = 'object';
  if (typeof result.properties !== 'object' || result.properties === null) {
    result.properties = {};
  }

  stripAdditionalProperties(result);
  return result;
}

/** Render a single JSON Schema property as a compact type string. */
function describeProperty(prop: unknown): string {
  if (!prop || typeof prop !== 'object') return 'unknown';
  const p = prop as {
    type?: unknown;
    enum?: unknown;
    items?: { type?: unknown; properties?: Record<string, unknown> };
  };
  const type = typeof p.type === 'string' ? p.type : 'unknown';

  if (Array.isArray(p.enum)) {
    return `${type} (one of: ${p.enum.join(', ')})`;
  }
  if (type === 'array' && p.items && typeof p.items === 'object') {
    if (p.items.properties && typeof p.items.properties === 'object') {
      return `array of objects with keys: ${Object.keys(p.items.properties).join(', ')}`;
    }
    if (typeof p.items.type === 'string') {
      return `array of ${p.items.type}`;
    }
  }
  return type;
}

/**
 * Build the compact `input_schema` (each argument → a type string) from a
 * JSON Schema parameters object, surfacing enums and array item shapes.
 */
export function toInputSchema(
  parameters: JsonSchemaObject,
): Record<string, string> {
  const properties = parameters.properties;
  if (!properties || typeof properties !== 'object') return {};

  return Object.fromEntries(
    Object.entries(properties as Record<string, unknown>).map(([key, prop]) => [
      key,
      describeProperty(prop),
    ]),
  );
}
