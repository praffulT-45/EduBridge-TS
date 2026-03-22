import { v4 as uuidv4 } from 'uuid';

export function shortId(): string {
  return uuidv4().replace(/-/g, '').slice(0, 12);
}

export function clean(doc: any): any {
  if (!doc) return doc;
  const { _id, ...rest } = doc;
  return rest;
}

export function cleanList(docs: any[]): any[] {
  return docs.map(d => {
    const { _id, password_hash, ...rest } = d;
    return rest;
  });
}
