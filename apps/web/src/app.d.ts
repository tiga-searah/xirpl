import type { AuthModel } from '@be/modules/auth/model';

declare global {
  namespace App {
    interface Locals {
      user: AuthModel['meResponse']['data'] | null;
      isAdmin: boolean;
    }
  }
}
