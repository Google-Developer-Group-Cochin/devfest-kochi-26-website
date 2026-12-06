export const fail = (error: string, status = 400) => Response.json({ error }, { status });

/** Runs a handler, turning a database failure into an answer the page can show. */
export async function guard(work: () => Promise<Response>, message = "The leaderboard is unreachable.") {
  try {
    return await work();
  } catch (error) {
    console.error(error);
    return fail(message, 502);
  }
}

export const body = async (request: Request): Promise<Record<string, unknown>> => {
  const json = await request.json().catch(() => null);
  return json && typeof json === "object" ? (json as Record<string, unknown>) : {};
};
