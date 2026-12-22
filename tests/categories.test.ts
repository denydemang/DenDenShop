import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { categorySchema } from "../src/lib/validators";

describe("Category tagline validation", () => {
  it("defaults tagline to empty string when omitted", () => {
    const parsed = categorySchema.parse({ name: "Template", sortOrder: 1 });
    assert.equal(parsed.tagline, "");
  });

  it("trims valid category taglines cleanly", () => {
    const parsed = categorySchema.parse({
      name: "Source Code",
      tagline: "  Kode bersih dan siap deploy.  ",
      sortOrder: 3,
    });
    assert.equal(parsed.tagline, "Kode bersih dan siap deploy.");
  });

  it("rejects category taglines longer than 160 characters", () => {
    const result = categorySchema.safeParse({
      name: "E-Book",
      tagline: "a".repeat(161),
      sortOrder: 2,
    });
    assert.equal(result.success, false);
  });
});
