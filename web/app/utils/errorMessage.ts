/**
 * Gets the message sent by our API. A fetch error's own message is a technical
 * summary of the request, so it is not shown to users.
 *
 * With `responseType: "text"` the JSON error body may arrive unparsed.
 */
export function getErrorMessage(error: unknown): string {
  let data = (error as { data?: unknown } | undefined)?.data;

  if (typeof data === "string") {
    try {
      data = JSON.parse(data);
    } catch {
      data = undefined;
    }
  }

  const message = (data as { message?: unknown } | undefined)?.message;

  return typeof message === "string" && message
    ? message
    : "Failed to generate alt text";
}
