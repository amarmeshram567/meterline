export const UNIQUE_VIOLATION = "23505";

export function createLeadRepository(pool) {
  return {
    /**
     * Inserts the lead for a report. Throws a pg error with code 23505 if the report
     * already has a lead (the unique constraint on report_id is the source of truth,
     * so two simultaneous submissions cannot both succeed).
     */
    async insertLead({ reportId, email, companyName, role, spendBand }) {
      const { rows } = await pool.query(
        `INSERT INTO leads (report_id, email, company_name, role, spend_band)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING email_status`,
        [reportId, email, companyName ?? null, role ?? null, spendBand ?? null],
      );
      return rows[0];
    },

    /** Records what happened to the report email. Only the three values the table allows are accepted. */
    async updateEmailStatus(reportId, status) {
      if (!["sent", "failed", "pending"].includes(status)) {
        throw new Error("Unknown email status.");
      }
      await pool.query("UPDATE leads SET email_status = $2 WHERE report_id = $1", [reportId, status]);
    },
  };
}
