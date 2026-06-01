import type { FinraConfig } from "./config.js";

interface TokenResponse {
  access_token: string;
  expires_in: number;
  token_type: string;
}

export interface CompareFilter {
  fieldName: string;
  fieldValue: string | number | boolean;
  compareType?: "EQUAL" | "NOT_EQUAL" | "GREATER" | "LESSER" | "GREATER_EQUAL" | "LESSER_EQUAL" | "LIKE";
}

export interface DateRangeFilter {
  fieldName: string;
  startDate?: string;
  endDate?: string;
}

export interface DomainFilter {
  fieldName: string;
  values: Array<string | number>;
}

export interface QueryPayload {
  fields?: string[];
  compareFilters?: CompareFilter[];
  dateRangeFilters?: DateRangeFilter[];
  domainFilters?: DomainFilter[];
  sortFields?: string[];
  limit?: number;
  offset?: number;
  async?: boolean;
}

export interface QueryArgs extends QueryPayload {
  group: string;
  dataset: string;
}

export class FinraClient {
  private token?: { value: string; expiresAt: number };

  constructor(private readonly config: FinraConfig) {}

  private async getToken(): Promise<string> {
    const now = Date.now();
    if (this.token && this.token.expiresAt > now + 30_000) {
      return this.token.value;
    }
    const basic = Buffer.from(`${this.config.clientId}:${this.config.clientSecret}`).toString("base64");
    const res = await fetch(this.config.tokenUrl, {
      method: "POST",
      headers: {
        Authorization: `Basic ${basic}`,
        Accept: "application/json",
      },
    });
    if (!res.ok) {
      const body = await res.text();
      throw new Error(`FINRA token request failed (${res.status}): ${body}`);
    }
    const data = (await res.json()) as TokenResponse;
    this.token = {
      value: data.access_token,
      expiresAt: now + Math.min(data.expires_in, 1800) * 1000,
    };
    return this.token.value;
  }

  async query(args: QueryArgs): Promise<{ records: unknown[]; recordCount: number; raw: unknown }> {
    const { group, dataset, ...payload } = args;
    const token = await this.getToken();
    const url = `${this.config.apiBase}/data/group/${encodeURIComponent(group)}/name/${encodeURIComponent(dataset)}`;

    const hasBody =
      payload.fields?.length ||
      payload.compareFilters?.length ||
      payload.dateRangeFilters?.length ||
      payload.domainFilters?.length ||
      payload.sortFields?.length;

    const init: RequestInit = hasBody
      ? {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({
            limit: payload.limit ?? 100,
            offset: payload.offset ?? 0,
            async: payload.async ?? false,
            ...payload,
          }),
        }
      : {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
          },
        };

    const finalUrl = hasBody
      ? url
      : `${url}?limit=${payload.limit ?? 100}&offset=${payload.offset ?? 0}${
          payload.async ? "&async=true" : ""
        }`;

    const res = await fetch(finalUrl, init);
    if (!res.ok) {
      const body = await res.text();
      throw new Error(`FINRA query ${group}/${dataset} failed (${res.status}): ${body}`);
    }

    const recordCount = Number(res.headers.get("record-count") ?? res.headers.get("Record-Count") ?? 0);
    const data = (await res.json()) as unknown;
    const records = Array.isArray(data) ? data : [];
    return { records, recordCount, raw: data };
  }
}
