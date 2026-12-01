import {
  ForbiddenError,
  NotFoundError,
  RepositoryError,
  ValidationError,
  type UserFacingError,
} from "@/lib/errors";

interface DbError {
  code?: string;
  message: string;
}

/** Translates PostgREST / Postgres errors into messages a user can act on. Raw details are only logged. */
export function toRepositoryError(error: DbError): UserFacingError {
  switch (error.code) {
    case "PGRST116": // .single() matched no row (missing, or hidden by RLS)
      return new NotFoundError();
    case "23514": // check constraint
    case "22P02": // invalid text representation
    case "22007": // invalid date
    case "22008": // date out of range
      return new ValidationError("Some values weren't accepted. Check the amount, date and text.");
    case "23503": // foreign key
      return new ValidationError("That category doesn't exist.");
    case "23505": // unique
      return new ValidationError("That already exists.");
    case "42501": // RLS / permission denied
      console.error("[db] permission denied:", error.code, error.message);
      return new ForbiddenError();
    case "PGRST205": // table not found in PostgREST's schema cache
    case "PGRST204": // column not found in schema cache
    case "42P01": // undefined table
    case "42703": // undefined column
      console.error("[db] schema missing:", error.code, error.message);
      return new RepositoryError(
        "The database isn't set up yet. Run supabase/migrations/0001_init.sql in the Supabase SQL Editor, then try again."
      );
    default:
      console.error("[db]", error.code, error.message);
      return new RepositoryError();
  }
}
