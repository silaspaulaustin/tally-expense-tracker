import { describe, expect, it } from "vitest";
import { routeAccess, safeNext } from "./routes";

describe("routeAccess", () => {
  it("sends signed-out visitors to login for app pages", () => {
    for (const path of ["/", "/expenses", "/income", "/budgets", "/reset-password", "/shared/abc"]) {
      expect(routeAccess(path, false)).toBe("to-login");
    }
  });

  it("lets signed-in users into app pages", () => {
    expect(routeAccess("/expenses", true)).toBe("allow");
  });

  it("keeps signed-in users out of guest-only pages", () => {
    expect(routeAccess("/login", true)).toBe("to-home");
    expect(routeAccess("/signup", true)).toBe("to-home");
    expect(routeAccess("/login", false)).toBe("allow");
  });

  it("always allows email-link handlers and setup help", () => {
    expect(routeAccess("/auth/callback", false)).toBe("allow");
    expect(routeAccess("/auth/confirm", true)).toBe("allow");
    expect(routeAccess("/setup-required", false)).toBe("allow");
  });
});

describe("safeNext", () => {
  it("keeps same-site paths", () => {
    expect(safeNext("/expenses?x=1")).toBe("/expenses?x=1");
  });
  it.each(["https://evil.test", "//evil.test", "/\\evil.test", "expenses", null, 42])(
    "rejects %s",
    (value) => {
      expect(safeNext(value)).toBe("/");
    }
  );
});
