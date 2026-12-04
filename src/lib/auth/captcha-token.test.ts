import { describe, expect, it } from "vitest";
import { CAPTCHA_FIELD } from "./captcha-config";
import { captchaTokenFrom } from "./captcha-token";

const formWith = (value?: string) => {
  const form = new FormData();
  if (value !== undefined) form.set(CAPTCHA_FIELD, value);
  return form;
};

describe("captchaTokenFrom", () => {
  it("returns the submitted token", () => {
    expect(captchaTokenFrom(formWith("0.abc-123"))).toBe("0.abc-123");
  });

  it("returns undefined when CAPTCHA isn't on the form", () => {
    expect(captchaTokenFrom(formWith())).toBeUndefined();
    expect(captchaTokenFrom(formWith("   "))).toBeUndefined();
  });

  it("rejects absurdly long values", () => {
    expect(captchaTokenFrom(formWith("x".repeat(5000)))).toBeUndefined();
  });
});
