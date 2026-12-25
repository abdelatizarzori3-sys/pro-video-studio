export type ExpressRequestLike = {
  query: any;
  headers: any;
  protocol?: string;
  params: any;
};

export type ExpressResponseLike = {
  status(code: number): ExpressResponseLike;
  json(body: unknown): ExpressResponseLike;
  send(body?: unknown): ExpressResponseLike;
  set(field: string, value: string): ExpressResponseLike;
  redirect(status: number, url: string): ExpressResponseLike;
  clearCookie(name: string, options?: any): ExpressResponseLike;
  cookie(name: string, value: string, options?: any): ExpressResponseLike;
};

export function readHeader(headers: any, name: string): string | undefined {
  const value = typeof headers?.get === "function"
    ? headers.get(name)
    : headers?.[name] ?? headers?.[name.toLowerCase()];
  if (Array.isArray(value)) return value.join(", ");
  return typeof value === "string" ? value : undefined;
}

export type ExpressAppLike = {
  get: (...args: any[]) => any;
};
