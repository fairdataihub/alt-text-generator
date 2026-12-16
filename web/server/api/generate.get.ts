const MAX_PROMPT_LENGTH = 2000;

export default defineEventHandler(async (event) => {
  const query = getQuery(event);

  const validation = validateImageUrl(query.imageUrl);
  if (!validation.isValid) {
    throw createError({ statusCode: 400, message: validation.error });
  }

  const prompt = typeof query.prompt === "string" ? query.prompt.trim() : "";
  if (prompt.length > MAX_PROMPT_LENGTH) {
    throw createError({
      statusCode: 400,
      message: `Prompt is too long (maximum ${MAX_PROMPT_LENGTH} characters)`,
    });
  }

  const apiServerUrl = process.env.API_SERVER_URL || "http://localhost:23711";

  let altText: string;
  try {
    altText = await $fetch<string>(`${apiServerUrl}/generate`, {
      query: { imageUrl: validation.url, ...(prompt && { prompt }) },
      responseType: "text",
    });
  } catch (error) {
    console.error("Alt text request failed:", error);

    // The fetch error's own message contains the internal server URL, so only
    // pass on the plain text body written by the Python server.
    const { statusCode, data } = error as {
      statusCode?: number;
      data?: unknown;
    };
    const isPlainText =
      typeof data === "string" && data !== "" && !data.startsWith("<");

    throw createError({
      statusCode: statusCode ?? 502,
      message: isPlainText ? data : "Failed to generate alt text",
    });
  }

  // Strings default to text/html, which would let model output run as markup
  setResponseHeader(event, "Content-Type", "text/plain; charset=utf-8");

  return altText;
});
