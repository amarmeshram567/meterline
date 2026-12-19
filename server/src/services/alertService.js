import { notFound } from "../utils/errors.js";

/**
 * Stores a price-drop alert sign-up. Sending alert emails is not built yet, so this only records the
 * address. The response is the same whether or not the address was already on the list.
 */
export function createAlertService({ reportRepository, alertRepository }) {
  return {
    async signUp({ email, reportSlug }) {
      let reportId = null;
      if (reportSlug) {
        reportId = await reportRepository.findIdBySlug(reportSlug);
        if (!reportId) {
          throw notFound("This report link is not valid.");
        }
      }
      await alertRepository.insertSignup({ email, reportId });
      return { saved: true };
    },
  };
}
