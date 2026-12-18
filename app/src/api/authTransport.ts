type TokenProvider = (forceRefresh?: boolean) => Promise<string | null>;

let provider: TokenProvider | undefined;

export function registerAccessTokenProvider(next: TokenProvider) {
  provider = next;
  return () => {
    if (provider === next) provider = undefined;
  };
}

export async function resolveAccessToken(supplied: string | null): Promise<string> {
  return supplied || (await provider?.()) || "";
}
