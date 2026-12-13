export function isPrivateOrLoopbackHost(rawHost: string): boolean;
export function isSafePublicDomain(rawDomain: string): boolean;
export function isSafeHttpsUrl(url: string): boolean;
export function checkNoForbiddenKeys(
  value: unknown,
  path: string,
  errors: string[],
): void;
export function validateWidgetManifestV2(
  widget: unknown,
  label: string,
  errors: string[],
): void;
export function validateCatalogV2(catalog: unknown, errors: string[]): void;
