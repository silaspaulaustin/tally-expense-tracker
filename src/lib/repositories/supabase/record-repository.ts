import type { SupabaseClient } from "@supabase/supabase-js";
import { NotFoundError } from "@/lib/errors";
import type { RecordRepository } from "../types";
import { toRepositoryError } from "./errors";
import type { Row, RowMapper } from "./mappers";

const PAGE_SIZE = 1000; // PostgREST's default maximum rows per request
const INSERT_CHUNK = 500;

/**
 * A user-scoped repository for any dated table (expenses, income).
 * New tables reuse it by supplying a RowMapper, without changing this class.
 * RLS already limits rows to the signed-in user; the explicit user_id filters are defence in depth.
 */
export class SupabaseRecordRepository<T extends { id: string }, TInput> implements RecordRepository<T, TInput> {
  constructor(
    private readonly db: SupabaseClient,
    private readonly table: string,
    private readonly userId: string,
    private readonly mapper: RowMapper<T, TInput>
  ) {}

  async list(): Promise<T[]> {
    const rows: Row[] = [];
    for (let from = 0; ; from += PAGE_SIZE) {
      const { data, error } = await this.db
        .from(this.table)
        .select(this.mapper.columns)
        .eq("user_id", this.userId)
        .order("date", { ascending: false })
        .order("created_at", { ascending: false })
        .order("id", { ascending: true })
        .range(from, from + PAGE_SIZE - 1);
      if (error) throw toRepositoryError(error);
      const page = (data ?? []) as unknown as Row[];
      rows.push(...page);
      if (page.length < PAGE_SIZE) break;
    }
    return rows.map((r) => this.mapper.toDomain(r));
  }

  async create(input: TInput): Promise<T> {
    const { data, error } = await this.db
      .from(this.table)
      .insert({ ...this.mapper.toRow(input), user_id: this.userId })
      .select(this.mapper.columns)
      .single();
    if (error) throw toRepositoryError(error);
    return this.mapper.toDomain(data as unknown as Row);
  }

  async createMany(inputs: TInput[]): Promise<number> {
    for (let i = 0; i < inputs.length; i += INSERT_CHUNK) {
      const rows = inputs
        .slice(i, i + INSERT_CHUNK)
        .map((input) => ({ ...this.mapper.toRow(input), user_id: this.userId }));
      const { error } = await this.db.from(this.table).insert(rows);
      if (error) throw toRepositoryError(error);
    }
    return inputs.length;
  }

  async update(id: string, input: TInput): Promise<T> {
    const { data, error } = await this.db
      .from(this.table)
      .update(this.mapper.toRow(input))
      .eq("id", id)
      .eq("user_id", this.userId)
      .select(this.mapper.columns)
      .single();
    if (error) throw toRepositoryError(error);
    return this.mapper.toDomain(data as unknown as Row);
  }

  async remove(id: string): Promise<void> {
    const { data, error } = await this.db
      .from(this.table)
      .delete()
      .eq("id", id)
      .eq("user_id", this.userId)
      .select("id");
    if (error) throw toRepositoryError(error);
    if (!data || data.length === 0) throw new NotFoundError();
  }

  async removeAll(): Promise<void> {
    const { error } = await this.db.from(this.table).delete().eq("user_id", this.userId);
    if (error) throw toRepositoryError(error);
  }
}
