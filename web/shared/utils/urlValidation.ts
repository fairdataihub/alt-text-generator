/**
 * Image URL validation, shared by the form and the API route.
 *
 * This only inspects the URL itself. The Python server resolves the hostname
 * and checks the resulting IP addresses before fetching anything.
 */

const MAX_URL_LENGTH = 2048;

type UrlValidationResult =
  | { isValid: true; url: string }
  | { isValid: false; error: string };

function isPrivateIPv4(a: number, b: number): boolean {
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 100 && b >= 64 && b <= 127) || // carrier-grade NAT, used by Tailscale
    (a === 169 && b === 254) || // link-local
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    a >= 224 // multicast and reserved
  );
}

/** Expects a hostname from `URL`, which has already normalized IP addresses. */
function isInternalHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/\.$/, "");

  if (host === "localhost" || host.endsWith(".localhost")) {
    return true;
  }

  // Tailscale MagicDNS names
  if (host === "ts.net" || host.endsWith(".ts.net")) {
    return true;
  }

  // `URL` wraps IPv6 addresses in brackets
  if (host.startsWith("[")) {
    const address = host.slice(1, -1);

    // IPv4-mapped, e.g. ::ffff:127.0.0.1 is normalized to ::ffff:7f00:1
    const mapped = address.match(/^::ffff:([\da-f]+):[\da-f]+$/);
    if (mapped?.[1]) {
      const high = Number.parseInt(mapped[1], 16);

      return isPrivateIPv4(high >> 8, high & 0xff);
    }

    return (
      address === "::" ||
      address === "::1" ||
      /^f[cd][\da-f]{2}:/.test(address) || // fc00::/7 unique local, includes Tailscale
      /^fe[89ab][\da-f]:/.test(address) // fe80::/10 link-local
    );
  }

  // Single-label names such as "nas" only resolve on a local network or tailnet
  if (!host.includes(".")) {
    return true;
  }

  const ipv4 = host.match(/^(\d+)\.(\d+)\.\d+\.\d+$/);

  return ipv4 !== null && isPrivateIPv4(Number(ipv4[1]), Number(ipv4[2]));
}

/** Returns the trimmed URL when it is valid, or a message for the user. */
export function validateImageUrl(input: unknown): UrlValidationResult {
  const url = typeof input === "string" ? input.trim() : "";

  if (!url) {
    return { isValid: false, error: "Image URL is required" };
  }

  if (url.length > MAX_URL_LENGTH) {
    return {
      isValid: false,
      error: `URL is too long (maximum ${MAX_URL_LENGTH} characters)`,
    };
  }

  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return { isValid: false, error: "Invalid URL format" };
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return { isValid: false, error: "Only HTTP and HTTPS URLs are allowed" };
  }

  if (parsed.username || parsed.password) {
    return { isValid: false, error: "URLs with credentials are not allowed" };
  }

  if (isInternalHost(parsed.hostname)) {
    return {
      isValid: false,
      error: "Access to internal network resources is not allowed",
    };
  }

  return { isValid: true, url };
}
