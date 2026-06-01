import { z } from "zod";
import type { FinraClient, QueryArgs } from "./finra-client.js";
import { DATASETS, findDataset } from "./catalog.js";

const compareTypeEnum = z.enum([
  "EQUAL",
  "NOT_EQUAL",
  "GREATER",
  "LESSER",
  "GREATER_EQUAL",
  "LESSER_EQUAL",
  "LIKE",
]);

const compareFilterSchema = z.object({
  fieldName: z.string(),
  fieldValue: z.union([z.string(), z.number(), z.boolean()]),
  compareType: compareTypeEnum.optional(),
});

const dateRangeFilterSchema = z.object({
  fieldName: z.string(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
});

const domainFilterSchema = z.object({
  fieldName: z.string(),
  values: z.array(z.union([z.string(), z.number()])),
});

const baseQueryShape = {
  fields: z.array(z.string()).optional().describe("Subset of fields to return. Omit for all fields."),
  compareFilters: z.array(compareFilterSchema).optional().describe("Field-level comparison filters."),
  dateRangeFilters: z.array(dateRangeFilterSchema).optional().describe("Date range filters (ISO yyyy-MM-dd)."),
  domainFilters: z.array(domainFilterSchema).optional().describe("IN-list filters."),
  sortFields: z.array(z.string()).optional().describe("Sort fields; prefix with '-' for descending."),
  limit: z.number().int().min(1).max(5000).optional().describe("Max records (sync max 5000)."),
  offset: z.number().int().min(0).max(500000).optional(),
};

export interface ToolDef {
  name: string;
  description: string;
  inputSchema: z.ZodObject<z.ZodRawShape>;
  handler: (args: Record<string, unknown>) => Promise<unknown>;
}

export function buildTools(client: FinraClient): ToolDef[] {
  const queryArgsSchema = z.object({
    group: z.string().describe("Dataset group, e.g. 'otcMarket', 'fixedIncomeMarket', 'registration'."),
    dataset: z.string().describe("Dataset name within the group, e.g. 'weeklySummary', 'trace'."),
    ...baseQueryShape,
  });

  const runQuery = async (args: QueryArgs) => {
    const { records, recordCount } = await client.query(args);
    return {
      group: args.group,
      dataset: args.dataset,
      recordCount,
      returned: records.length,
      records,
    };
  };

  const tools: ToolDef[] = [
    {
      name: "finra_query",
      description:
        "Generic FINRA Query API request. Use finra_list_datasets first to discover valid group/dataset combos and field names. " +
        "Supports compare/date-range/domain filters, projection, and pagination. Sync cap is 5,000 records.",
      inputSchema: queryArgsSchema,
      handler: async (args) => runQuery(queryArgsSchema.parse(args) as QueryArgs),
    },
    {
      name: "finra_list_datasets",
      description: "List FINRA Query API datasets in the local catalog, optionally filtered by category or substring.",
      inputSchema: z.object({
        category: z.string().optional().describe("Filter by category: Equity, Fixed Income, Registration, Firm, FINRA Content."),
        search: z.string().optional().describe("Case-insensitive substring match on group/dataset/description."),
      }),
      handler: async (raw) => {
        const args = z
          .object({ category: z.string().optional(), search: z.string().optional() })
          .parse(raw);
        const needle = args.search?.toLowerCase();
        return DATASETS.filter((d) => {
          if (args.category && d.category.toLowerCase() !== args.category.toLowerCase()) return false;
          if (
            needle &&
            !d.group.toLowerCase().includes(needle) &&
            !d.dataset.toLowerCase().includes(needle) &&
            !d.description.toLowerCase().includes(needle)
          ) {
            return false;
          }
          return true;
        });
      },
    },
    {
      name: "finra_describe_dataset",
      description: "Look up catalog metadata for a specific FINRA group/dataset.",
      inputSchema: z.object({
        group: z.string(),
        dataset: z.string(),
      }),
      handler: async (raw) => {
        const args = z.object({ group: z.string(), dataset: z.string() }).parse(raw);
        const info = findDataset(args.group, args.dataset);
        if (!info) {
          return {
            found: false,
            message: `No catalog entry for ${args.group}/${args.dataset}. The API may still accept it — try finra_query.`,
          };
        }
        return { found: true, ...info };
      },
    },
    {
      name: "finra_trace_corporate_bonds",
      description:
        "Curated wrapper for TRACE corporate-bond trade reports (fixedIncomeMarket/trace). " +
        "Filter by CUSIP, symbol, or trade-date range.",
      inputSchema: z.object({
        cusip: z.string().optional(),
        symbol: z.string().optional(),
        startDate: z.string().optional().describe("ISO date yyyy-MM-dd"),
        endDate: z.string().optional().describe("ISO date yyyy-MM-dd"),
        limit: z.number().int().min(1).max(5000).optional(),
        offset: z.number().int().min(0).optional(),
      }),
      handler: async (raw) => {
        const args = z
          .object({
            cusip: z.string().optional(),
            symbol: z.string().optional(),
            startDate: z.string().optional(),
            endDate: z.string().optional(),
            limit: z.number().int().min(1).max(5000).optional(),
            offset: z.number().int().min(0).optional(),
          })
          .parse(raw);
        const compareFilters = [
          ...(args.cusip ? [{ fieldName: "cusip", fieldValue: args.cusip, compareType: "EQUAL" as const }] : []),
          ...(args.symbol ? [{ fieldName: "issueSymbolIdentifier", fieldValue: args.symbol, compareType: "EQUAL" as const }] : []),
        ];
        const dateRangeFilters =
          args.startDate || args.endDate
            ? [{ fieldName: "tradeReportDate", startDate: args.startDate, endDate: args.endDate }]
            : undefined;
        return runQuery({
          group: "fixedIncomeMarket",
          dataset: "trace",
          compareFilters: compareFilters.length ? compareFilters : undefined,
          dateRangeFilters,
          limit: args.limit,
          offset: args.offset,
        });
      },
    },
    {
      name: "finra_short_interest",
      description:
        "Curated wrapper for consolidated short interest (otcMarket/consolidatedShortInterest). " +
        "Filter by symbol and/or settlement date range.",
      inputSchema: z.object({
        symbol: z.string().optional(),
        startDate: z.string().optional(),
        endDate: z.string().optional(),
        limit: z.number().int().min(1).max(5000).optional(),
      }),
      handler: async (raw) => {
        const args = z
          .object({
            symbol: z.string().optional(),
            startDate: z.string().optional(),
            endDate: z.string().optional(),
            limit: z.number().int().min(1).max(5000).optional(),
          })
          .parse(raw);
        return runQuery({
          group: "otcMarket",
          dataset: "consolidatedShortInterest",
          compareFilters: args.symbol
            ? [{ fieldName: "symbolCode", fieldValue: args.symbol, compareType: "EQUAL" }]
            : undefined,
          dateRangeFilters:
            args.startDate || args.endDate
              ? [{ fieldName: "settlementDate", startDate: args.startDate, endDate: args.endDate }]
              : undefined,
          limit: args.limit,
        });
      },
    },
    {
      name: "finra_otc_weekly_summary",
      description:
        "Curated wrapper for OTC equity weekly trade summary (otcMarket/weeklySummary). " +
        "Filter by symbol and/or week-ending date.",
      inputSchema: z.object({
        symbol: z.string().optional(),
        startDate: z.string().optional(),
        endDate: z.string().optional(),
        limit: z.number().int().min(1).max(5000).optional(),
      }),
      handler: async (raw) => {
        const args = z
          .object({
            symbol: z.string().optional(),
            startDate: z.string().optional(),
            endDate: z.string().optional(),
            limit: z.number().int().min(1).max(5000).optional(),
          })
          .parse(raw);
        return runQuery({
          group: "otcMarket",
          dataset: "weeklySummary",
          compareFilters: args.symbol
            ? [{ fieldName: "issueSymbolIdentifier", fieldValue: args.symbol, compareType: "EQUAL" }]
            : undefined,
          dateRangeFilters:
            args.startDate || args.endDate
              ? [{ fieldName: "weekStartDate", startDate: args.startDate, endDate: args.endDate }]
              : undefined,
          limit: args.limit,
        });
      },
    },
    {
      name: "finra_firm_profile",
      description:
        "Curated wrapper for firm profile lookup (registration/firmProfile). Provide a CRD number.",
      inputSchema: z.object({
        crdNumber: z.string().describe("Firm CRD number."),
      }),
      handler: async (raw) => {
        const args = z.object({ crdNumber: z.string() }).parse(raw);
        return runQuery({
          group: "registration",
          dataset: "firmProfile",
          compareFilters: [
            { fieldName: "firmCrdNumber", fieldValue: args.crdNumber, compareType: "EQUAL" },
          ],
        });
      },
    },
  ];

  return tools;
}
