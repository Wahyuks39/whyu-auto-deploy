const AdmZip = require("adm-zip");

module.exports = async (req, res) => {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  try {
    const token = req.headers["x-vercel-token"];
    if (!token) return res.status(401).json({ error: "Vercel API Token belum diisi." });

    const { projectName, zipBase64, target = "production" } = req.body || {};
    if (!projectName || !/^[a-z0-9][a-z0-9-]{0,99}$/.test(projectName)) {
      return res.status(400).json({ error: "Nama project hanya boleh huruf kecil, angka, dan tanda hubung." });
    }
    if (!zipBase64 || typeof zipBase64 !== "string") {
      return res.status(400).json({ error: "File ZIP tidak ditemukan." });
    }

    const zip = new AdmZip(Buffer.from(zipBase64, "base64"));
    const entries = zip.getEntries().filter(e => !e.isDirectory && !e.entryName.startsWith("__MACOSX/"));
    if (!entries.length) return res.status(400).json({ error: "ZIP kosong." });
    if (entries.length > 500) return res.status(413).json({ error: "Maksimal 500 file per deployment." });

    const files = entries.map(entry => {
      const name = entry.entryName.replace(/\\/g, "/").replace(/^\.\/+/, "");
      if (name.startsWith("/") || name.split("/").some(part => part === "..")) {
        throw new Error("ZIP berisi path file yang tidak aman.");
      }
      const data = entry.getData();
      return { file: name, data: data.toString("base64"), encoding: "base64" };
    });

    const response = await fetch("https://api.vercel.com/v13/deployments", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        name: projectName,
        files,
        target: target === "preview" ? undefined : "production",
        projectSettings: { framework: null }
      })
    });

    const result = await response.json();
    if (!response.ok) {
      return res.status(response.status).json({
        error: result.error?.message || result.message || "Vercel menolak deployment.",
        details: result.error?.code || undefined
      });
    }
    return res.status(200).json({
      id: result.id,
      url: result.url ? `https://${result.url}` : null,
      state: result.readyState || result.status || "BUILDING",
      inspectorUrl: result.inspectorUrl || null
    });
  } catch (error) {
    return res.status(500).json({ error: error.message || "Terjadi kesalahan saat deploy." });
  }
};
