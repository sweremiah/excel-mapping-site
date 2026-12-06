import {
  createGridFromArray,
  type Grid,
  type MappingConfig,
  type ParsedWorkbook,
} from "excel-mapping";

export interface SampleWorkbook {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly fileName: string;
  readonly workbook: ParsedWorkbook;
  readonly starterConfig: MappingConfig;
}

function makeParsedWorkbook(sheetsMap: Record<string, Grid>): ParsedWorkbook {
  const sheets = Object.keys(sheetsMap);
  return {
    sheets,
    grid(sheetName: string): Grid {
      const g = sheetsMap[sheetName];
      if (!g) {
        throw new Error(`Sheet "${sheetName}" not found in sample workbook.`);
      }
      return g;
    },
  };
}

export function createSampleWorkbooks(): SampleWorkbook[] {
  // Sample 1: Invoice with KV metadata + continuous line-items table + merged banner
  const invoiceGrid = createGridFromArray(
    [
      ["ACME CONSULTING — TAX INVOICE", null, null, null, null],
      [null, null, null, null, null],
      ["Invoice No:", "INV-2026-0042", null, "Issue Date:", "2026-04-12"],
      ["Client:", "Northwind Traders", null, "Currency:", "USD"],
      [null, null, null, null, null],
      ["Item", "Qty", "Unit Price", "Total", "Notes"],
      ["Architecture Consulting", 12, 185, 2220, "Phase 1 discovery"],
      ["Excel Pipeline Setup", 1, 1500, 1500, "Declarative mapping"],
      ["Managed Hosting (Annual)", 2, 420, 840, "US-East cluster"],
      ["Team Onboarding", 4, 250, 1000, "2-day workshop"],
      [null, null, null, null, null],
      [null, null, "Subtotal:", 5560, null],
      [null, null, "Tax (10%):", 556, null],
      [null, null, "Grand Total:", 6116, null],
    ],
    {
      merges: ["A1:E1"],
    },
  );

  const summaryGrid = createGridFromArray([
    ["Account Summary", null, null],
    ["Account Manager", "Elena Rostova", null],
    ["Payment Terms", "Net 30", null],
    ["Status", "Issued", null],
  ]);

  const invoiceSample: SampleWorkbook = {
    id: "invoice",
    name: "Invoice (KV + Line Items)",
    description: "Mixed single key-value fields and a continuous below table with merged title.",
    fileName: "sample-invoice.xlsx",
    workbook: makeParsedWorkbook({
      Invoice: invoiceGrid,
      Summary: summaryGrid,
    }),
    starterConfig: {
      specVersion: 1,
      sheet: "Invoice",
      mappings: [
        {
          key: "invoice_no",
          direction: "right",
          occurrence: "single",
          header: { start: "A3", end: "A3" },
          rangeType: null,
          rangeValue: null,
          expectedHeaderText: ["Invoice No:"],
        },
        {
          key: "client",
          direction: "right",
          occurrence: "single",
          header: { start: "A4", end: "A4" },
          rangeType: null,
          rangeValue: null,
          expectedHeaderText: ["Client:"],
        },
        {
          key: "line_items",
          direction: "below",
          occurrence: "continuous",
          header: { start: "A6", end: "D6" },
          rangeType: "untilBlank",
          rangeValue: null,
          expectedHeaderText: ["Item", "Qty", "Unit Price", "Total"],
        },
        {
          key: "grand_total",
          direction: "right",
          occurrence: "single",
          header: { start: "C14", end: "C14" },
          rangeType: null,
          rangeValue: null,
          expectedHeaderText: ["Grand Total:"],
        },
      ],
    },
  };

  // Sample 2: Horizontal Quarterly KPI Matrix (direction: "right")
  const kpiGrid = createGridFromArray(
    [
      ["FY2026 QUARTERLY KPI MATRIX", null, null, null, null, null],
      ["Region:", "APAC", null, "Prepared By:", "Finance Ops", null],
      [null, null, null, null, null, null],
      ["Quarter", "Q1 2026", "Q2 2026", "Q3 2026", "Q4 2026", "YTD Total"],
      ["Revenue ($k)", 420, 485, 530, 610, 2045],
      ["Operating Cost ($k)", 295, 310, 325, 350, 1280],
      ["Net Margin (%)", "29.8%", "36.1%", "38.7%", "42.6%", "37.4%"],
      ["Active Accounts", 124, 141, 163, 189, 189],
    ],
    {
      merges: ["A1:F1"],
    },
  );

  const kpiSample: SampleWorkbook = {
    id: "quarterly-kpi",
    name: "Quarterly KPI Matrix (Horizontal)",
    description: "Horizontal continuous extraction reading right across quarters until 'YTD Total'.",
    fileName: "sample-quarterly-kpi.xlsx",
    workbook: makeParsedWorkbook({
      "KPI Report": kpiGrid,
    }),
    starterConfig: {
      specVersion: 1,
      sheet: "KPI Report",
      mappings: [
        {
          key: "region",
          direction: "right",
          occurrence: "single",
          header: { start: "A2", end: "A2" },
          rangeType: null,
          rangeValue: null,
          expectedHeaderText: ["Region:"],
        },
        {
          key: "quarterly_kpis",
          direction: "right",
          occurrence: "continuous",
          header: { start: "A4", end: "A8" },
          rangeType: "untilValue",
          rangeValue: "YTD Total",
          expectedHeaderText: [
            "Quarter",
            "Revenue ($k)",
            "Operating Cost ($k)",
            "Net Margin (%)",
            "Active Accounts",
          ],
        },
      ],
    },
  };

  return [invoiceSample, kpiSample];
}
