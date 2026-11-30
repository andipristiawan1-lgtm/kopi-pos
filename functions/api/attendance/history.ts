// language: TS, Cloudflare Pages Function — riwayat absensi + paksa checkout (owner only)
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

  const url = new URL(context.request.url);
  const month = url.searchParams.get("month"); // "2025-01" → rekap bulanan
  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta", year: "numeric", month: "2-digit", day: "2-digit",
  }).format(new Date());
  const date = url.searchParams.get("date") || today;

  if (month) {
    const { results } = await context.env.DB.prepare(
      `SELECT a.id, a.work_date, a.check_in, a.check_out, a.status, u.name, u.role
       FROM attendance_logs a JOIN users u ON a.user_id = u.id
       WHERE substr(a.work_date, 1, 7) = ?
       ORDER BY a.work_date DESC, a.check_in ASC`,
    ).bind(month).all();
    return Response.json({ data: results });
  }

  // Mode hari: semua karyawan aktif tampil, yang tidak absen tetap kelihatan
  const { results } = await context.env.DB.prepare(
    `SELECT u.name, u.role, a.id AS log_id, a.check_in, a.check_out, a.status
     FROM users u
     LEFT JOIN attendance_logs a ON a.user_id = u.id AND a.work_date = ?
     WHERE u.is_active = 1
     ORDER BY u.name ASC`,
  ).bind(date).all();
  return Response.json({ data: results, date });
};

export const onRequestPatch: PagesFunction<{ DB: D1Database }> = async (context) => {
  if (!(await checkOwner(context)))
    return Response.json({ error: "Akses Ditolak" }, { status: 403 });
  const body: any = await context.request.json();
  const logId = Number(body.id);
  const now = Math.floor(Date.now() / 1000);
  const res = await context.env.DB.prepare(
    "UPDATE attendance_logs SET check_out = ?, updated_at = ? WHERE id = ? AND check_out IS NULL",
  ).bind(now, now, logId).run();
  if (!res.success || ((res.meta as any)?.changes ?? 1) === 0)
    return Response.json({ error: "Log tidak ditemukan / sudah checkout" }, { status: 400 });
  return Response.json({ success: true });
};
