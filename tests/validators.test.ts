import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createOrderSchema } from "../src/lib/validators";

const BASE_ORDER = {
  customerName: "Budi Santoso",
  customerPhone: "081234567890",
  items: [{ productId: "prod-1", qty: 1 }],
};

describe("Checkout order email requirement", () => {
  it("rejects orders without customerEmail", () => {
    const missing = createOrderSchema.safeParse(BASE_ORDER);
    assert.equal(missing.success, false);

    const empty = createOrderSchema.safeParse({ ...BASE_ORDER, customerEmail: "" });
    assert.equal(empty.success, false);

    const blank = createOrderSchema.safeParse({ ...BASE_ORDER, customerEmail: "   " });
    assert.equal(blank.success, false);
  });

  it("rejects invalid email formats and accepts trimmed valid emails", () => {
    const invalid = createOrderSchema.safeParse({
      ...BASE_ORDER,
      customerEmail: "budi-not-an-email",
    });
    assert.equal(invalid.success, false);

    const valid = createOrderSchema.safeParse({
      ...BASE_ORDER,
      customerEmail: "  budi@contoh.com  ",
    });
    assert.equal(valid.success, true);
    if (valid.success) {
      assert.equal(valid.data.customerEmail, "budi@contoh.com");
    }
  });
});
