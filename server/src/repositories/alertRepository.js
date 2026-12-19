/**
 * Price-alert SQL. A repeat sign-up is ignored by the unique constraint, so the response
 * never reveals whether an address was already on the list.
 */
export function createAlertRepository(pool) {
  return {
    async insertSignup({ email, reportId }) {
      await pool.query(
        `INSERT INTO price_alert_signups (email, report_id)
         VALUES ($1, $2)
         ON CONFLICT ON CONSTRAINT price_alert_signups_email_report_key DO NOTHING`,
        [email, reportId],
      );
    },
  };
}
