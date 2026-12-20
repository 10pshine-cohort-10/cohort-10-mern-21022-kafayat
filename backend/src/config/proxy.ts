const rawProxyHops: string =
  process.env.TRUST_PROXY_HOPS ?? "0";

if (!/^(0|[1-9]\d*)$/.test(rawProxyHops)) {
  throw new Error(
    "TRUST_PROXY_HOPS must be a non-negative integer."
  );
}

const proxyHops: number = Number(rawProxyHops);

if (!Number.isSafeInteger(proxyHops)) {
  throw new TypeError("Invalid TRUST_PROXY_HOPS value.");
}

export const TRUST_PROXY_HOPS: number = proxyHops;
