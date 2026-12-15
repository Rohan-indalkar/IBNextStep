import api from './axiosInstance';
import { ops, schemas } from './catalog.json';

export const available = (role, group) => ops.filter((o) => o.roles.includes(role) && o.group === group);
export const schema = (s) => (s?.$ref ? schemas[s.$ref.split('/').pop()] : s);
export function shape(op) {
  const properties = {},
    required = [];
  for (const p of op.params) {
    properties[p.name] = p.schema;
    if (p.required) required.push(p.name);
  }
  if (op.body) {
    properties.payload = op.body;
    required.push('payload');
  }
  return { type: 'object', properties, required };
}
export function clean(value, s) {
  const field = schema(s);
  if (value === '' || value == null) return undefined;
  if (value instanceof File) return value;
  if (Array.isArray(value))
    return value.map((v) => clean(v, field?.items)).filter((v) => v !== undefined);
  if (typeof value === 'object') {
    const result = {};
    for (const [key, v] of Object.entries(value)) {
      const x = clean(v, field?.properties?.[key] || field?.additionalProperties);
      if (x !== undefined) result[key] = x;
    }
    return result;
  }
  if (field?.format === 'date-time') return new Date(value).toISOString();
  if (['integer', 'number'].includes(field?.type)) return Number(value);
  if (field?.type === 'boolean') return value === true || value === 'true';
  return value;
}
export async function execute(op, values) {
  const args = clean(values, shape(op)),
    params = {};
  let url = op.path;
  for (const p of op.params) {
    const v = args[p.name];
    if (p.in === 'path') {
      if (v == null || v === '' || ['.', '..'].includes(String(v)))
        throw Error('Enter a valid ' + p.name);
      url = url.replace('{' + p.name + '}', encodeURIComponent(v));
    } else if (v !== undefined) params[p.name] = v;
  }
  let data = args.payload;
  if (op.mime.includes('multipart')) {
    data = new FormData();
    for (const [key, value] of Object.entries(args.payload || {})) {
      for (const item of Array.isArray(value) ? value : [value]) {
        if (item instanceof File) data.append(key, item);
        else if (typeof item === 'object') {
          const json = JSON.stringify(item);
          data.append(
            key,
            op.path.includes('assignments') || op.method === 'post'
              ? json
              : new Blob([json], { type: 'application/json' }),
          );
        } else data.append(key, item);
      }
    }
  }
  const binary =
    op.method === 'get' && /\/(file|download|pdf|export|excel|csv|template)(\/|$)/.test(url);
  const res = await api.request({
    method: op.method,
    url,
    params,
    data,
    paramsSerializer: { indexes: null },
    responseType: binary ? 'blob' : 'json',
    quiet404: url === '/student/resume' && op.method === 'get',
  });
  if (binary) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(res.data);
    a.download =
      res.headers['content-disposition']?.match(/filename="?([^";]+)/i)?.[1] ||
      'IBNextStep.' +
        (res.data.type.includes('pdf') ? 'pdf' : res.data.type.includes('sheet') ? 'xlsx' : 'csv');
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  }
  return {
    data: binary ? null : res.data?.data === undefined ? res.data : res.data.data,
    message: binary ? 'Download started' : res.data?.message,
  };
}

export function missing(field, value) {
  const s = schema(field);
  if (s?.properties)
    return Object.entries(s.properties).some(([k, v]) => {
      const x = value?.[k];
      return (
        (s.required?.includes(k) && (x == null || x === '' || (Array.isArray(x) && !x.length))) ||
        (x != null && missing(v, x))
      );
    });
  if (s?.items) return value?.some((v) => missing(s.items, v));
  return false;
}
