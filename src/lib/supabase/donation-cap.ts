import type { SupabaseClient } from "@supabase/supabase-js";

export interface FundingCapacity {
  /** Admin-set funding target for the student (BDT). */
  required: number;
  /** Sum of approved donations (BDT). */
  approved: number;
  /** Sum of pending donations waiting for review (BDT). */
  pending: number;
  /** required - approved - pending, never below zero (BDT). */
  remaining: number;
}

type Numeric = number | string | null | undefined;

function toNumber(value: Numeric): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

/**
 * Reads how much a student can still receive. The SQL function counts both
 * approved and pending donations, so two pending payments cannot overfill a
 * campaign. If `supabase/donation-cap.sql` has not been run yet, it falls back
 * to the public views (approved donations only).
 */
export async function getFundingCapacity(
  supabase: SupabaseClient,
  studentId: string,
): Promise<FundingCapacity | null> {
  try {
    const { data, error } = await supabase.rpc("student_funding_capacity", {
      p_student_id: studentId,
    });

    if (!error && data) {
      const row = (Array.isArray(data) ? data[0] : data) as
        | Record<string, Numeric>
        | undefined;
      if (row) {
        const required = toNumber(row.required);
        const approved = toNumber(row.approved);
        const pending = toNumber(row.pending);
        return {
          required,
          approved,
          pending,
          remaining:
            row.remaining === undefined || row.remaining === null
              ? Math.max(0, required - approved - pending)
              : toNumber(row.remaining),
        };
      }
    }
  } catch {
    // Fall back to the public views below.
  }

  const [{ data: studentRow }, { data: summaryRow }] = await Promise.all([
    supabase
      .from("public_students")
      .select("required_amount")
      .eq("id", studentId)
      .maybeSingle(),
    supabase
      .from("student_funding_summary")
      .select("raised")
      .eq("student_id", studentId)
      .maybeSingle(),
  ]);

  if (!studentRow) return null;

  const required = toNumber(
    (studentRow as { required_amount?: Numeric }).required_amount,
  );
  const approved = toNumber((summaryRow as { raised?: Numeric } | null)?.raised);

  return {
    required,
    approved,
    pending: 0,
    remaining: Math.max(0, required - approved),
  };
}
