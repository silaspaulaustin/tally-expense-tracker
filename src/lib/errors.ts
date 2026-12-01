import type { ActionErrorCode } from "./actions/result";

/**
 * An error whose message is safe to show to the user.
 * Anything else is treated as unexpected and replaced with a generic message.
 */
export class UserFacingError extends Error {
  constructor(message: string, readonly code: ActionErrorCode = "failed") {
    super(message);
    this.name = new.target.name;
  }
}

export class AuthRequiredError extends UserFacingError {
  constructor(message = "Your session has ended. Sign in again.") {
    super(message, "unauthenticated");
  }
}

export class ValidationError extends UserFacingError {
  constructor(message: string) {
    super(message, "invalid");
  }
}

export class NotFoundError extends UserFacingError {
  constructor(message = "That record no longer exists. It may have been deleted in another tab.") {
    super(message, "not_found");
  }
}

export class ForbiddenError extends UserFacingError {
  constructor(message = "You don't have permission to do that. If this keeps happening, the database permissions may need to be set up again.") {
    super(message, "forbidden");
  }
}

export class RepositoryError extends UserFacingError {
  constructor(message = "We couldn't reach the database. Check your connection and try again.") {
    super(message, "failed");
  }
}
