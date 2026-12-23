import "server-only";

import { callKsm } from "@ksm/shared/server/ksm/client";
import type { AppSession } from "@ksm/shared/lib/types/auth";

export type AdminResetPasswordResult = {
  userId: string;
  username: string;
  email: string;
  temporaryPassword: string;
};

export function adminResetUserPassword(userId: string, session: AppSession) {
  return callKsm<AdminResetPasswordResult>(
    `/api/auth/users/${userId}/reset-password`,
    { method: "POST", body: {} },
    { session },
  );
}
