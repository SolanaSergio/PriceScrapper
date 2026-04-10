import { Env, Product } from "../types";

interface AlertData {
  product: Product;
  oldPrice: number;
  newPrice: number;
  dropPercentage: number;
}

/**
 * Send a price drop alert via Discord webhook.
 */
export async function sendDiscordAlert(
  alert: AlertData,
  env: Env
): Promise<void> {
  if (!env.DISCORD_WEBHOOK_URL) return;

  const isGlitch = alert.dropPercentage >= 90;
  const emoji = isGlitch ? "🚨🔥" : alert.dropPercentage >= 70 ? "🔥" : "💰";
  const label = isGlitch
    ? "PRICE GLITCH DETECTED"
    : `${alert.dropPercentage.toFixed(0)}% PRICE DROP`;

  const embed = {
    title: `${emoji} ${label}`,
    description: alert.product.name,
    color: isGlitch ? 0xff0000 : alert.dropPercentage >= 70 ? 0xff6600 : 0x00cc00,
    fields: [
      {
        name: "Original Price",
        value: `~~$${alert.oldPrice.toFixed(2)}~~`,
        inline: true,
      },
      {
        name: "Current Price",
        value: `**$${alert.newPrice.toFixed(2)}**`,
        inline: true,
      },
      {
        name: "Savings",
        value: `${alert.dropPercentage.toFixed(1)}% off ($${(alert.oldPrice - alert.newPrice).toFixed(2)})`,
        inline: true,
      },
      {
        name: "Store",
        value: alert.product.store,
        inline: true,
      },
    ],
    url: alert.product.url,
    timestamp: new Date().toISOString(),
    footer: {
      text: "PriceScrapper • Act fast, glitches don't last!",
    },
  };

  await fetch(env.DISCORD_WEBHOOK_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      username: "PriceScrapper",
      embeds: [embed],
    }),
  });
}
