module.exports = async (req, res) => {
  if (req.method !== "GET") return res.status(405).json({ error: "Method not allowed" });
  const token = req.headers["x-vercel-token"];
  const id = req.query.id;
  if (!token || !id) return res.status(400).json({ error: "Token dan deployment ID diperlukan." });
  try {
    const r = await fetch(`https://api.vercel.com/v13/deployments/${encodeURIComponent(id)}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const data = await r.json();
    if (!r.ok) return res.status(r.status).json({ error: data.error?.message || "Gagal membaca status." });
    res.status(200).json({
      state: data.readyState || data.status || "UNKNOWN",
      url: data.url ? `https://${data.url}` : null,
      error: data.errorMessage || null
    });
  } catch {
    res.status(502).json({ error: "Tidak dapat menghubungi Vercel." });
  }
};
