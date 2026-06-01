export interface DatasetInfo {
  group: string;
  dataset: string;
  category: string;
  description: string;
}

// Curated catalog of FINRA Query API datasets.
// Sourced from https://developer.finra.org/catalog. Group identifiers reflect
// the URL path segment used in /data/group/{group}/name/{dataset}.
export const DATASETS: DatasetInfo[] = [
  // ---------- Equity / OTC Market ----------
  { group: "otcMarket", dataset: "weeklySummary", category: "Equity", description: "OTC equity weekly trade summary by security." },
  { group: "otcMarket", dataset: "monthlySummary", category: "Equity", description: "OTC equity monthly trade summary by security." },
  { group: "otcMarket", dataset: "blocksSummary", category: "Equity", description: "ATS block-size trade summary." },
  { group: "otcMarket", dataset: "otcBlockSummary", category: "Equity", description: "Non-ATS OTC block-size trade summary." },
  { group: "otcMarket", dataset: "otcDailyList", category: "Equity", description: "Daily list of OTC securities and corporate actions." },
  { group: "otcMarket", dataset: "consolidatedShortInterest", category: "Equity", description: "Bi-monthly consolidated short interest positions." },
  { group: "otcMarket", dataset: "regShoDaily", category: "Equity", description: "Reg SHO daily short sale volume files." },
  { group: "otcMarket", dataset: "thresholdList", category: "Equity", description: "Reg SHO threshold securities list." },
  { group: "otcMarket", dataset: "alternativeDisplayFacility", category: "Equity", description: "ADF reported trade data." },

  // ---------- Fixed Income ----------
  { group: "fixedIncomeMarket", dataset: "trace", category: "Fixed Income", description: "TRACE corporate bond trade reports." },
  { group: "fixedIncomeMarket", dataset: "treasuryDailyAggregates", category: "Fixed Income", description: "Aggregated daily Treasury trading activity." },
  { group: "fixedIncomeMarket", dataset: "treasuryMonthlyAggregates", category: "Fixed Income", description: "Aggregated monthly Treasury trading activity." },
  { group: "fixedIncomeMarket", dataset: "agencyDebtMarketBreadth", category: "Fixed Income", description: "Agency debt market breadth indicators." },
  { group: "fixedIncomeMarket", dataset: "agencyDebtMarketSentiment", category: "Fixed Income", description: "Agency debt market sentiment indicators." },
  { group: "fixedIncomeMarket", dataset: "corporateDebtMarketBreadth", category: "Fixed Income", description: "Corporate debt market breadth indicators." },
  { group: "fixedIncomeMarket", dataset: "corporateDebtMarketSentiment", category: "Fixed Income", description: "Corporate debt market sentiment indicators." },
  { group: "fixedIncomeMarket", dataset: "corporate144aDebtMarketBreadth", category: "Fixed Income", description: "144A corporate debt breadth indicators." },
  { group: "fixedIncomeMarket", dataset: "corporate144aDebtMarketSentiment", category: "Fixed Income", description: "144A corporate debt sentiment indicators." },
  { group: "fixedIncomeMarket", dataset: "corporateAndAgencyCappedVolume", category: "Fixed Income", description: "Capped volume for corporate & agency bonds." },
  { group: "fixedIncomeMarket", dataset: "securitizedProductCappedVolume", category: "Fixed Income", description: "Capped volume for securitized products." },

  // ---------- Registration ----------
  { group: "registration", dataset: "firmProfile", category: "Registration", description: "Registered firm profile data." },
  { group: "registration", dataset: "firmRegistrations", category: "Registration", description: "Firm registration status by jurisdiction." },
  { group: "registration", dataset: "firmDisclosures", category: "Registration", description: "Firm regulatory disclosures." },
  { group: "registration", dataset: "firmRegistrationStatusHistory", category: "Registration", description: "Historical firm registration status changes." },
  { group: "registration", dataset: "brokerDealerFirmList", category: "Registration", description: "List of registered broker-dealer firms." },
  { group: "registration", dataset: "branchList", category: "Registration", description: "Branch office list." },
  { group: "registration", dataset: "branchDelta", category: "Registration", description: "Incremental branch data updates." },
  { group: "registration", dataset: "compositeBranch", category: "Registration", description: "Composite branch records." },
  { group: "registration", dataset: "compositeIndividual", category: "Registration", description: "Composite individual records." },
  { group: "registration", dataset: "individualDelta", category: "Registration", description: "Incremental individual registration updates." },
  { group: "registration", dataset: "registeredIndividualSearch", category: "Registration", description: "Search registered individuals." },
  { group: "registration", dataset: "individualPreRegistrationSearch", category: "Registration", description: "Pre-registration individual search." },
  { group: "registration", dataset: "individualFingerprint", category: "Registration", description: "Individual fingerprint card status." },
  { group: "registration", dataset: "u4FormPrefill", category: "Registration", description: "U4 form prefill data." },
  { group: "registration", dataset: "registrationValidation", category: "Registration", description: "Validate proposed individual registration." },
  { group: "registration", dataset: "alteredSsnAndDob", category: "Registration", description: "Records with altered SSN/DOB." },
  { group: "registration", dataset: "accounting", category: "Registration", description: "Registration accounting data." },

  // ---------- Firm ----------
  { group: "firm", dataset: "4530CustomerComplaints", category: "Firm", description: "Rule 4530 customer complaint filings." },

  // ---------- FINRA Content ----------
  { group: "finraContent", dataset: "finraRulebook", category: "FINRA Content", description: "FINRA rulebook entries." },
  { group: "finraContent", dataset: "industrySnapshotFirmRegistrationTypes", category: "FINRA Content", description: "Industry snapshot: firm registration types." },
];

export function findDataset(group: string, dataset: string): DatasetInfo | undefined {
  const g = group.toLowerCase();
  const d = dataset.toLowerCase();
  return DATASETS.find(
    (entry) => entry.group.toLowerCase() === g && entry.dataset.toLowerCase() === d,
  );
}
