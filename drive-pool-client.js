(() => {
  "use strict";
  if (window.__ALS_DRIVE_POOL_CLIENT__) return;
  window.__ALS_DRIVE_POOL_CLIENT__ = true;
  const buckets = new Set(["avatars","badge-images","community-media","forum-media","reciter-media"]);
  const client = () => window.mezquitaSupabase || null;

  async function sync(bucket, path, file) {
    const sb = client();
    if (!sb || !buckets.has(bucket) || !path) return { status: "skipped" };
    try {
      const { data, error } = await sb.functions.invoke("google-drive-pool-sync", {
        body: {
          action: "sync",
          bucket,
          path,
          file_name: file?.name || String(path).split("/").pop() || "archivo",
          mime_type: file?.type || "application/octet-stream",
          size_bytes: Number(file?.size) || 0
        }
      });
      if (error) throw error;
      const result = data || { status: "unknown" };
      window.dispatchEvent(new CustomEvent("als:drive-pool-sync", { detail: { bucket, path, ...result } }));
      if (result.status === "no_capacity" || result.status === "pending") {
        console.info("Drive pool: archivo pendiente de sincronización.", bucket, path);
      }
      return result;
    } catch (error) {
      console.warn("Drive pool: no se pudo sincronizar el archivo.", bucket, path, error?.message || error);
      window.dispatchEvent(new CustomEvent("als:drive-pool-sync", { detail: { bucket, path, status: "failed", error: error?.message || "Error de sincronización" } }));
      return { status: "failed", error: error?.message || "Error de sincronización" };
    }
  }

  function install() {
    const sb = client();
    if (!sb?.storage || sb.storage.__alsDrivePoolPatched) return false;
    const originalFrom = sb.storage.from.bind(sb.storage);
    sb.storage.from = function (bucket) {
      const api = originalFrom(bucket);
      if (!buckets.has(bucket) || api.__alsDrivePoolPatched) return api;
      const originalUpload = api.upload.bind(api);
      api.upload = async function (path, file, options) {
        const result = await originalUpload(path, file, options);
        if (!result?.error) void sync(bucket, path, file);
        return result;
      };
      api.__alsDrivePoolPatched = true;
      return api;
    };
    sb.storage.__alsDrivePoolPatched = true;
    return true;
  }

  window.ALSDrivePool = { sync, install };
  if (!install()) {
    const timer = setInterval(() => {
      if (install()) clearInterval(timer);
    }, 100);
    setTimeout(() => clearInterval(timer), 10000);
  }
})();