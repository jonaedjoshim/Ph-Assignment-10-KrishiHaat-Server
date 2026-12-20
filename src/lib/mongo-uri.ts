import { Resolver } from "node:dns/promises";

// Some local/ISP resolvers refuse MongoDB Atlas SRV lookups
// (querySrv ECONNREFUSED), and the driver only retries DNS timeouts,
// not ECONNREFUSED. Resolve SRV/TXT ourselves with public resolvers
// and hand the driver a standard mongodb:// URI, whose hostnames are
// resolved through the normal lookup path. Falls back to the original
// SRV URI if every resolver fails (e.g. build environments without
// outbound UDP 53).

const RESOLVER_SETS: string[][] = [
  ["8.8.8.8", "8.8.4.4"],
  ["1.1.1.1"],
  ["9.9.9.9", "8.8.8.8"],
];

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function resolveMongoUri(uri: string): Promise<string> {
  if (!uri.startsWith("mongodb+srv://")) return uri;

  let url: URL;
  try {
    url = new URL(uri);
  } catch {
    return uri;
  }

  const srvHost = url.hostname;
  let lastError: unknown = null;

  for (let attempt = 0; attempt < RESOLVER_SETS.length; attempt++) {
    const servers = RESOLVER_SETS[attempt];
    if (!servers) continue;
    const resolver = new Resolver();
    resolver.setServers(servers);
    try {
      const records = await resolver.resolve(srvHost, "SRV");
      if (records.length === 0) continue;

      const hosts = records
        .map((r) => `${r.name}:${r.port ?? 27017}`)
        .join(",");

      const params = new URLSearchParams(url.search);
      params.delete("srvServiceName");
      params.delete("srvMaxHosts");
      params.delete("srvAllowedHostsSuffix");
      params.delete("srvHostValidator");

      try {
        const txt = await resolver.resolve(srvHost, "TXT");
        const flat = txt.flat().join("");
        for (const [key, value] of new URLSearchParams(flat)) {
          if (!params.has(key)) params.set(key, value);
        }
      } catch {
        // TXT is optional (authSource/replicaSet defaults are fine).
      }

      if (!params.has("tls") && !params.has("ssl")) params.set("tls", "true");

      const credentials = url.username
        ? `${url.username}${url.password ? `:${url.password}` : ""}@`
        : "";
      const dbName = url.pathname === "/" ? "" : url.pathname;

      return `mongodb://${credentials}${hosts}${dbName}?${params.toString()}`;
    } catch (error) {
      lastError = error;
      if (attempt < RESOLVER_SETS.length - 1) await sleep(500);
    }
  }

  console.warn(
    "MongoDB SRV resolution failed via public resolvers, falling back to driver SRV lookup:",
    lastError instanceof Error ? lastError.message : lastError,
  );
  return uri;
}
