/**
 * Shared helper for generating unique Lead IDs and notifying the Goals WhatsApp Bot.
 */

export interface GoalsFloorsLeadWebhookPayload {
  leadId: string;
  source: string;
  name: string;
  phone: string;
  email?: string;
  city?: string;
  state?: string;
  address?: string;
  company?: string;
  interest?: string;
  discountStatus?: string;
  dealerName?: string;
  message?: string;
}

export function generateLeadId(): string {
  const randomSuffix = Math.floor(Math.random() * 1000)
    .toString()
    .padStart(3, '0');
  return `GF-${Date.now()}-${randomSuffix}`;
}

export async function notifyWhatsAppBot(
  payload: GoalsFloorsLeadWebhookPayload
): Promise<'success' | 'failure' | 'skipped'> {
  const webhookUrl = process.env.WHATSAPP_BOT_WEBHOOK_URL;
  const webhookSecret = process.env.WHATSAPP_BOT_WEBHOOK_SECRET;

  if (!webhookUrl || !webhookSecret) {
    console.warn('WHATSAPP_BOT_WEBHOOK_URL or WHATSAPP_BOT_WEBHOOK_SECRET is not defined');
    return 'skipped';
  }

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000);

    const res = await fetch(webhookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': webhookSecret,
        'x-admin-key': webhookSecret,
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!res.ok) {
      const resText = await res.text();
      console.error(
        `[GoalsFloors WhatsApp Webhook] FAILED — HTTP ${res.status}: ${resText.slice(0, 300)}`
      );
      return 'failure';
    }

    return 'success';
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error('[GoalsFloors WhatsApp Webhook] Exception/Timeout:', message);
    return 'failure';
  }
}
