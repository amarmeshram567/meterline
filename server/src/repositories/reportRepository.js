/**
 * All report SQL lives here. Every query uses bound parameters ($1, $2, ...), so
 * user input is never concatenated into SQL text.
 */

export function createReportRepository(pool) {
  return {
    /**
     * Inserts a report, its ordered workload lines and its calculation snapshot in one transaction.
     * The snapshot is stored so the public page shows the same numbers later, even after prices change.
     */
    async insertReportWithLines({ slug, source, lines, calculation }) {
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        const { rows } = await client.query(
          `INSERT INTO reports (
             public_slug, source, pricing_version,
             current_monthly_usd_micros, optimized_monthly_usd_micros, result_snapshot
           )
           VALUES ($1, $2, $3, $4, $5, $6::jsonb)
           RETURNING id, public_slug, created_at`,
          [
            slug,
            source,
            calculation.pricingVersion,
            calculation.totals.currentMonthlyMicro,
            calculation.totals.optimizedMonthlyMicro,
            JSON.stringify(calculation),
          ],
        );
        const report = rows[0];

        for (const [position, line] of lines.entries()) {
          await client.query(
            `INSERT INTO workload_lines (
               report_id, position, provider, model_id, monthly_requests,
               avg_input_tokens, avg_output_tokens, task_type, quality_requirement,
               repeated_prefix_pct, batch_eligible_pct, value_origin
             ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)`,
            [
              report.id,
              position,
              line.provider,
              line.modelId,
              line.monthlyRequests,
              line.avgInputTokens,
              line.avgOutputTokens,
              line.taskType,
              line.qualityRequirement,
              line.repeatedPrefixPct,
              line.batchEligiblePct,
              JSON.stringify(line.valueOrigin ?? {}),
            ],
          );
        }

        await client.query("COMMIT");
        return report;
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      } finally {
        client.release();
      }
    },

    /** Returns the report row plus its lines, or null. Internal id is returned to services only. */
    async findBySlug(slug) {
      const { rows: reportRows } = await pool.query(
        `SELECT id, public_slug, source, pricing_version, current_monthly_usd_micros,
                optimized_monthly_usd_micros, result_snapshot, created_at
           FROM reports
          WHERE public_slug = $1`,
        [slug],
      );
      const report = reportRows[0];
      if (!report) {
        return null;
      }
      const { rows: lineRows } = await pool.query(
        `SELECT provider, model_id, monthly_requests, avg_input_tokens, avg_output_tokens,
                task_type, quality_requirement, repeated_prefix_pct, batch_eligible_pct
           FROM workload_lines
          WHERE report_id = $1
          ORDER BY position ASC`,
        [report.id],
      );
      return { ...report, lines: lineRows };
    },

    async findIdBySlug(slug) {
      const { rows } = await pool.query("SELECT id FROM reports WHERE public_slug = $1", [slug]);
      return rows[0]?.id ?? null;
    },
  };
}
