import "server-only";

import { callKsm } from "@ksm/shared/server/ksm/client";
import type { AppSession } from "@ksm/shared/lib/types/auth";

export type NotificationChannel = "EMAIL" | "SMS" | "WHATSAPP" | "PUSH" | "WEBSOCKET" | "IN_APP";

export type SendNotificationBody = {
  recipientUserId?: string;
  recipientAddress: string;
  channel: NotificationChannel;
  templateCode?: string;
  subject: string;
  body: string;
  variables?: Record<string, unknown>;
  metadata?: Record<string, string>;
  application?: string;
};

export type NotificationDelivery = {
  id: string;
  channel: string;
  status: string;
  recipientAddress: string;
  subject?: string;
  requestedAt: string;
};

export function sendNotification(body: SendNotificationBody, session: AppSession) {
  return callKsm<NotificationDelivery>(
    "/api/notifications/deliveries",
    { method: "POST", body },
    { session },
  );
}
