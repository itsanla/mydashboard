export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { watchDeadlines } = await import("./lib/deadline");
    watchDeadlines();
  }
}
