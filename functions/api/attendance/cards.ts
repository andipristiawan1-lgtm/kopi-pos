// language: TS, Cloudflare Pages Function — daftar kartu & regenerate token (owner only)
async function checkOwner(context: any) {
  const cookie = context.request.headers.get("Cookie");
  const match = cookie?.match(/session_token=([^;]+)/);
  if (!match) return false;
  const session = await context.env.DB.prepare(
    "SELECT u.role FROM sessions s JOIN users u ON s.user_id = u.id WHERE s.id = ?",
  ).bind(match[1]).first<any>();
  return session?.role === "owner";
}

export const onRequestGet: PagesFunction<{ DB: D1Database }> = async (context) => {
  if (!(await checkOwner(context)))
    return Response.json({ error: "Akses Ditolak" }, { status: 403 });
  const { results } = await context.env.DB.prepare(
    "SELECT id, name, email, role, is_active, card_token FROM users ORDER BY role DESC, name ASC",
  ).all();
  return Response.json({ data: results });
};

export const onRequestPost: PagesFunction<{ DB: D1Database }> = async (context) => {
  if (!(await checkOwner(context)))
    return Response.json({ error: "Akses Ditolak" }, { status: 403 });
  try {
    const body: any = await context.request.json();
    const userId = Number(body.userId);
    const target = await context.env.DB.prepare(
      "SELECT id, role FROM users WHERE id = ?",
    ).bind(userId).first<any>();
    if (!target)
      return Response.json({ error: "User tidak ditemukan" }, { status: 404 });

    // Token baru 32-hex — kartu lama otomatis hangus
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    const token = Array.from(bytes).map((b) => b.toString(16).padStart(2, "0")).join("");

    await context.env.DB.prepare(
      "UPDATE users SET card_token = ? WHERE id = ?",
    ).bind(token, userId).run();

    return Response.json({ success: true, token });
  } catch {
    return Response.json({ error: "Gagal membuat token" }, { status: 500 });
  }
};
