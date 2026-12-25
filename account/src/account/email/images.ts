/** The sign-in email's pictures, served by the account host under /email/. Inboxes load them long
 * after an email is sent, so never remove one: add a new name when a picture changes. */
import fieldDark from "./img/field-dark.png";
import fieldLight from "./img/field-light.png";
import lockupDark from "./img/lockup-dark.png";
import lockupLight from "./img/lockup-light.png";
import slats from "./img/slats.jpg";
import threadEndDark from "./img/thread-end-dark.png";
import threadEndLight from "./img/thread-end-light.png";
import threadStartDark from "./img/thread-start-dark.png";
import threadStartLight from "./img/thread-start-light.png";

export const EMAIL_IMAGES: Record<string, ArrayBuffer> = {
  "/email/field-dark.png": fieldDark,
  "/email/field-light.png": fieldLight,
  "/email/lockup-dark.png": lockupDark,
  "/email/lockup-light.png": lockupLight,
  "/email/slats.jpg": slats,
  "/email/thread-end-dark.png": threadEndDark,
  "/email/thread-end-light.png": threadEndLight,
  "/email/thread-start-dark.png": threadStartDark,
  "/email/thread-start-light.png": threadStartLight,
};
