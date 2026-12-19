/**
 * Daily Gemini budget ledger, kept in PostgreSQL so every server instance shares it.
 *
 * Each call first reserves its worst-case cost in one atomic UPDATE. The UPDATE only succeeds
 * while reserved + spent + new reservation stays within the cap, so concurrent requests cannot
 * overspend. After the call, the reservation is replaced by the measured cost. A timeout keeps the
 * full reservation as spent, because the provider may still have billed the request.
 *
 * Every method throws on database failure. The caller treats that as "budget unknown" and makes no call.
 */
export function createBudgetLedger(pool) {
  return {
    /** Returns true when the reservation was admitted, false when it would exceed the cap. */
    async reserve({ usageDate, amountMicro, capMicro }) {
      await pool.query(
        "INSERT INTO ai_usage_daily (usage_date) VALUES ($1) ON CONFLICT (usage_date) DO NOTHING",
        [usageDate],
      );
      const result = await pool.query(
        `UPDATE ai_usage_daily
            SET reserved_usd_micros = reserved_usd_micros + $2::bigint,
                call_count = call_count + 1,
                updated_at = now()
          WHERE usage_date = $1::date
            AND reserved_usd_micros + spent_usd_micros + $2::bigint <= $3::bigint
        RETURNING usage_date`,
        [usageDate, amountMicro.toString(), capMicro.toString()],
      );
      return result.rowCount === 1;
    },

    /** Replaces a reservation with the measured cost. Reserved never goes below zero. */
    async settle({ usageDate, reservedMicro, actualMicro }) {
      await pool.query(
        `UPDATE ai_usage_daily
            SET reserved_usd_micros = reserved_usd_micros - $2::bigint,
                spent_usd_micros = spent_usd_micros + $3::bigint,
                updated_at = now()
          WHERE usage_date = $1::date`,
        [usageDate, reservedMicro.toString(), actualMicro.toString()],
      );
    },

    /** One row per attempt. It stores hashes and counts only, never the description text. */
    async logRequest({ ipHash, usageDate, inputChars, outcome, reservedMicro, actualMicro }) {
      await pool.query(
        `INSERT INTO ai_request_log
           (ip_hash, usage_date, input_chars, outcome, reserved_usd_micros, actual_usd_micros)
         VALUES ($1, $2::date, $3, $4, $5::bigint, $6::bigint)`,
        [
          ipHash,
          usageDate,
          inputChars,
          outcome,
          reservedMicro.toString(),
          actualMicro === null ? null : actualMicro.toString(),
        ],
      );
    },
  };
}
