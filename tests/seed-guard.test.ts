import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { evaluateSeedPlan } from "../prisma/seed-guard.mjs";

describe("Database seed guard", () => {
  it("seeds admin, settings, and sample catalog only on a completely empty database", () => {
    const plan = evaluateSeedPlan(
      { adminCount: 0, settingCount: 0, categoryCount: 0, productCount: 0, orderCount: 0 },
      {}
    );
    assert.equal(plan.skipAll, false);
    assert.equal(plan.seedAdmin, true);
    assert.equal(plan.seedSettings, true);
    assert.equal(plan.seedCatalog, true);
    assert.equal(plan.runBackfill, false);
  });

  it("skips everything when database already contains data", () => {
    const plan = evaluateSeedPlan(
      { adminCount: 1, settingCount: 1, categoryCount: 4, productCount: 6, orderCount: 2 },
      {}
    );
    assert.equal(plan.skipAll, true);
    assert.equal(plan.seedAdmin, false);
    assert.equal(plan.seedSettings, false);
    assert.equal(plan.seedCatalog, false);
    assert.equal(plan.runBackfill, false);
  });

  it("does not re-seed sample catalog if admin deleted all sample products", () => {
    const plan = evaluateSeedPlan(
      { adminCount: 1, settingCount: 1, categoryCount: 0, productCount: 0, orderCount: 0 },
      {}
    );
    assert.equal(plan.skipAll, true);
    assert.equal(plan.seedCatalog, false);
    assert.equal(plan.runBackfill, false);
  });

  it("does not re-seed when orders or categories exist even if products are zero", () => {
    const plan = evaluateSeedPlan(
      { adminCount: 1, settingCount: 1, categoryCount: 2, productCount: 0, orderCount: 0 },
      {}
    );
    assert.equal(plan.skipAll, true);
    assert.equal(plan.seedCatalog, false);
  });

  it("respects SKIP_SEED=true and opt-in SEED_BACKFILL=true / SEED_SAMPLE_DATA=true", () => {
    const skipped = evaluateSeedPlan(
      { adminCount: 0, settingCount: 0, categoryCount: 0, productCount: 0, orderCount: 0 },
      { SKIP_SEED: "true" }
    );
    assert.equal(skipped.skipAll, true);

    const backfill = evaluateSeedPlan(
      { adminCount: 1, settingCount: 1, categoryCount: 4, productCount: 6, orderCount: 0 },
      { SEED_BACKFILL: "true" }
    );
    assert.equal(backfill.skipAll, false);
    assert.equal(backfill.runBackfill, true);
    assert.equal(backfill.seedCatalog, false);

    const explicitSample = evaluateSeedPlan(
      { adminCount: 1, settingCount: 1, categoryCount: 0, productCount: 0, orderCount: 0 },
      { SEED_SAMPLE_DATA: "true" }
    );
    assert.equal(explicitSample.seedCatalog, true);
  });
});
