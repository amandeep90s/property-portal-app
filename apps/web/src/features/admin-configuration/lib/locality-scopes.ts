import type { AdminAccessResponse } from "@repo/contracts";

export type LocalityScope = { countryCode: string; stateCode: string; cityName: string };

export function getLocalityScopes(grants: AdminAccessResponse["grants"]): LocalityScope[] | null {
  const configuration = grants.filter((grant) => grant.permission === "CONFIGURATION");
  if (configuration.some((grant) => grant.scopeType === "GLOBAL")) return null;
  const scopes = new Map<string, LocalityScope>();
  for (const grant of configuration) {
    if (grant.scopeType !== "CITY") continue;
    const scope = { countryCode: grant.countryCode, stateCode: grant.stateCode, cityName: grant.cityName };
    scopes.set(localityScopeKey(scope), scope);
  }
  return [...scopes.values()];
}

export function localityScopeKey(scope: LocalityScope) {
  return JSON.stringify([scope.countryCode, scope.stateCode, scope.cityName]);
}
