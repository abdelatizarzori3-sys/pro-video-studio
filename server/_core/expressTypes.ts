export type ExpressRequestLike = {
  query: Record<string, unknown>;
  headers: Record<string, string | string[] | undefined>;
  protocol: string;
  params: Record<string, string>;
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

export type ExpressAppLike = {
  get: (...args: any[]) => any;
};
