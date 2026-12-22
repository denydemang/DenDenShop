import net from "node:net";

const MAX_ATTEMPTS = 30;
const RETRY_DELAY_MS = 2000;

function writeLog(message) {
  process.stdout.write(`[DenDenShop] ${message}\n`);
}

function parseMysqlTarget(rawUrl) {
  if (!rawUrl || (!rawUrl.startsWith("mysql://") && !rawUrl.startsWith("mysqls://"))) {
    throw new Error(
      "DATABASE_URL wajib menggunakan format mysql://user:password@host:3306/nama_database"
    );
  }
  const parsed = new URL(rawUrl);
  const host = parsed.hostname;
  const port = parsed.port ? Number.parseInt(parsed.port, 10) : 3306;
  if (!host || !Number.isFinite(port)) {
    throw new Error("Host atau port pada DATABASE_URL MySQL tidak valid.");
  }
  return { host, port };
}

function tryConnect(host, port) {
  return new Promise((resolve) => {
    const socket = new net.Socket();
    const done = (ok) => {
      socket.destroy();
      resolve(ok);
    };
    socket.setTimeout(2000);
    socket.once("connect", () => done(true));
    socket.once("timeout", () => done(false));
    socket.once("error", () => done(false));
    socket.connect(port, host);
  });
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function main() {
  const { host, port } = parseMysqlTarget(process.env.DATABASE_URL || "");
  writeLog(`Menunggu koneksi MySQL di ${host}:${port}...`);

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    const ready = await tryConnect(host, port);
    if (ready) {
      writeLog(`MySQL siap menerima koneksi (${host}:${port}).`);
      return;
    }
    if (attempt < MAX_ATTEMPTS) {
      await sleep(RETRY_DELAY_MS);
    }
  }

  throw new Error(
    `Gagal terhubung ke MySQL di ${host}:${port} setelah ${MAX_ATTEMPTS * (RETRY_DELAY_MS / 1000)} detik.`
  );
}

main().catch((err) => {
  process.stderr.write(`[DenDenShop] ${err instanceof Error ? err.message : String(err)}\n`);
  process.exit(1);
});
