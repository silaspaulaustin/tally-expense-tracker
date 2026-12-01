import type { SupabaseClient } from "@supabase/supabase-js";
import { NotFoundError } from "@/lib/errors";
import type { Budget, BudgetInput } from "@/lib/types";
import type { BudgetRepository } from "../types";
import { toRepositoryError } from "./errors";
import { budgetMapper, type Row } from "./mappers";

const TABLE = "budgets";
const CONFLICT_TARGET = "user_id,month,category";

export class SupabaseBudgetRepository implements BudgetRepository {
  constructor(
    private readonly db: SupabaseClient,
    private readonly userId: string
  ) {}

  async list(): Promise<Budget[]> {
    const { data, error } = await this.db
      .from(TABLE)
      .select(budgetMapper.columns)
      .eq("user_id", this.userId)
      .order("month", { ascending: false });
    if (error) throw toRepositoryError(error);
    return ((data ?? []) as unknown as Row[]).map(budgetMapper.toDomain);
  }

  async save(input: BudgetInput): Promise<Budget> {
    const { data, error } = await this.db
      .from(TABLE)
      .upsert({ ...budgetMapper.toRow(input), user_id: this.userId }, { onConflict: CONFLICT_TARGET })
      .select(budgetMapper.columns)
      .single();
    if (error) throw toRepositoryError(error);
    return budgetMapper.toDomain(data as unknown as Row);
  }

  async remove(id: string): Promise<void> {
    const { data, error } = await this.db
      .from(TABLE)
      .delete()
      .eq("id", id)
      .eq("user_id", this.userId)
      .select("id");
    if (error) throw toRepositoryError(error);
    if (!data || data.length === 0) throw new NotFoundError("That budget no longer exists.");
  }

  async copyMonth(fromMonth: string, toMonth: string): Promise<number> {
    const source = (await this.list()).filter((b) => b.month === fromMonth);
    if (source.length === 0) return 0;
    const rows = source.map((b) => ({
      ...budgetMapper.toRow({ month: toMonth, category: b.category, cents: b.cents }),
      user_id: this.userId,
    }));
    const { error } = await this.db
      .from(TABLE)
      .upsert(rows, { onConflict: CONFLICT_TARGET, ignoreDuplicates: true });
    if (error) throw toRepositoryError(error);
    return source.length;
  }
}
