export function evaluateSeedPlan(counts, env = {}) {
  if (env.SKIP_SEED === "true") {
    return {
      skipAll: true,
      seedAdmin: false,
      seedSettings: false,
      seedCatalog: false,
      runBackfill: false,
      reason: "SKIP_SEED=true",
    };
  }

  const adminCount = Number(counts.adminCount || 0);
  const settingCount = Number(counts.settingCount || 0);
  const categoryCount = Number(counts.categoryCount || 0);
  const productCount = Number(counts.productCount || 0);
  const orderCount = Number(counts.orderCount || 0);

  const hasCatalogOrOrders = categoryCount > 0 || productCount > 0 || orderCount > 0;
  const isFreshDb = adminCount === 0 && settingCount === 0 && !hasCatalogOrOrders;

  const seedAdmin = adminCount === 0;
  const seedSettings = settingCount === 0;
  const seedCatalog = !hasCatalogOrOrders && (isFreshDb || env.SEED_SAMPLE_DATA === "true");
  const runBackfill = !seedCatalog && hasCatalogOrOrders && env.SEED_BACKFILL === "true";

  const skipAll = !seedAdmin && !seedSettings && !seedCatalog && !runBackfill;
  return {
    skipAll,
    seedAdmin,
    seedSettings,
    seedCatalog,
    runBackfill,
    reason: skipAll
      ? `database sudah berisi data (admin=${adminCount}, setting=${settingCount}, kategori=${categoryCount}, produk=${productCount}, pesanan=${orderCount})`
      : isFreshDb
      ? "database masih kosong"
      : "melengkapi entitas awal yang belum ada",
  };
}
