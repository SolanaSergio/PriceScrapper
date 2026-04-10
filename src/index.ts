import { Env } from "./types";
import { handleApiRequest } from "./routes/api";
import { serveDashboard } from "./routes/dashboard";
import { checkAllPrices } from "./lib/priceChecker";

export default {
  /**
   * HTTP request handler — serves the dashboard and API.
   */
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const path = url.pathname;

    // CORS preflight
    if (request.method === "OPTIONS") {
      return new Response(null, {
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type",
        },
      });
    }

    // API routes
    if (path.startsWith("/api/")) {
      return handleApiRequest(request, path, env);
    }

    // Dashboard
    return serveDashboard();
  },

  /**
   * Cron trigger — automatically checks prices on schedule.
   */
  async scheduled(controller: ScheduledController, env: Env, ctx: ExecutionContext) {
    ctx.waitUntil(
      checkAllPrices(env).then((result) => {
        console.log(`[CRON] ${result}`);
      })
    );
  },
} satisfies ExportedHandler<Env>;
