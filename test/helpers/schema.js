// A small JSON Schema checker for the contracts: type, const, enum, required, properties,
// additionalProperties, items, min/max, minItems/maxItems, minLength/maxLength, pattern, $ref to #/$defs.
// Returns a list of problems; an empty list means the value fits the schema.
function check(schema, value, root = schema, path = "$") {
  const errs = [];
  const add = m => errs.push(`${path}: ${m}`);
  if (schema.$ref) {
    const name = schema.$ref.replace("#/$defs/", "");
    if (!root.$defs || !root.$defs[name]) return [`${path}: unknown $ref ${schema.$ref}`];
    return check(root.$defs[name], value, root, path);
  }
  const typeOf = v => v === null ? "null" : Array.isArray(v) ? "array" : Number.isInteger(v) ? "integer" : typeof v;
  if (schema.type) {
    const types = [].concat(schema.type), t = typeOf(value);
    const ok = types.some(x => x === t || (x === "number" && t === "integer"));
    if (!ok) { add(`expected ${types.join("|")}, got ${t}`); return errs; }
  }
  if ("const" in schema && value !== schema.const) add(`expected ${JSON.stringify(schema.const)}`);
  if (schema.enum && !schema.enum.includes(value)) add(`${JSON.stringify(value)} is not one of ${schema.enum.join(", ")}`);
  if (typeof value === "number") {
    if (schema.minimum != null && value < schema.minimum) add(`below minimum ${schema.minimum}`);
    if (schema.maximum != null && value > schema.maximum) add(`above maximum ${schema.maximum}`);
  }
  if (typeof value === "string") {
    if (schema.minLength != null && value.length < schema.minLength) add(`shorter than ${schema.minLength}`);
    if (schema.maxLength != null && [...value].length > schema.maxLength) add(`longer than ${schema.maxLength}`);
    if (schema.pattern && !new RegExp(schema.pattern).test(value)) add(`${JSON.stringify(value)} does not match ${schema.pattern}`);
  }
  if (Array.isArray(value)) {
    if (schema.minItems != null && value.length < schema.minItems) add(`fewer than ${schema.minItems} items`);
    if (schema.maxItems != null && value.length > schema.maxItems) add(`more than ${schema.maxItems} items`);
    if (schema.items) value.forEach((v, i) => errs.push(...check(schema.items, v, root, `${path}[${i}]`)));
  }
  if (value && typeof value === "object" && !Array.isArray(value)) {
    for (const k of schema.required || []) if (!(k in value)) add(`missing ${k}`);
    const props = schema.properties || {};
    for (const [k, v] of Object.entries(value)) {
      if (props[k]) errs.push(...check(props[k], v, root, `${path}.${k}`));
      else if (schema.additionalProperties === false) add(`unexpected property ${k}`);
      else if (schema.additionalProperties && typeof schema.additionalProperties === "object") errs.push(...check(schema.additionalProperties, v, root, `${path}.${k}`));
    }
  }
  return errs;
}
module.exports = { check };
