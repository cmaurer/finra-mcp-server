export interface FinraConfig {
  clientId: string;
  clientSecret: string;
  apiBase: string;
  tokenUrl: string;
}

export function loadConfig(): FinraConfig {
  const clientId = process.env.FINRA_CLIENT_ID;
  const clientSecret = process.env.FINRA_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    throw new Error(
      "FINRA_CLIENT_ID and FINRA_CLIENT_SECRET must be set. " +
        "Provision credentials in the FINRA API Console at https://developer.finra.org.",
    );
  }
  return {
    clientId,
    clientSecret,
    apiBase: process.env.FINRA_API_BASE ?? "https://api.finra.org",
    tokenUrl:
      process.env.FINRA_TOKEN_URL ??
      "https://ews.fip.finra.org/fip/rest/ews/oauth2/access_token?grant_type=client_credentials",
  };
}
