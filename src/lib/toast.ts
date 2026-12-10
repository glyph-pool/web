import { sileo } from "sileo";

/**
 * Sileo-backed toast facade. Keeps call sites terse while all notifications use
 * the physics-based Sileo surface.
 */
export const toast = {
  success(message: string) {
    return sileo.success({ title: message });
  },
  error(message: string) {
    return sileo.error({ title: message });
  },
  warning(message: string) {
    return sileo.warning({ title: message });
  },
  info(message: string) {
    return sileo.info({ title: message });
  },
};
