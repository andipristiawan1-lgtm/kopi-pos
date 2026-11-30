// language: TS, Cloudflare Pages Function
// *scan pertama hari itu = check-in, scan kedua = check-out, jeda 60 detik anti ganda*
function jakartaParts() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).formatToParts(new Date());
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "00";
  return {
    date: `${get("year")}-${get("month")}-${get("day")}`,
    time: `${get("hour")}:${get("minute")}`,
  };
}

async function requireStaff(context: any) {
  const cookie = context.request.headers.get("Cookie");
  const match = cookie?.match(/session_token=([^;]+)/);
  if (!match) return null;
  const session = await context.env.DB.prepare(
    `SELECT u.id, u.role FROM sessions s JOIN users u ON s.user_id = u.id
     WHERE s.id = ? AND s.expires_at > ? AND u.is_active = 1`,
  )
    .bind(match[1], Math.floor(Date.now() / 1000))
    .first<any>();
  return session?.role === "owner" || session?.role === "cashier" ? session : null;
}

export const onRequestPost: PagesFunction<{ DB: D1Database }> = async (context) => {
  try {
    if (!(await requireStaff(context)))
      return Response.json({ error: "Akses Ditolak" }, { status: 403 });

    const body: any = await context.request.json();
    const token = String(body.token || "").trim();
    if (!token)
      return Response.json({ error: "Token kosong" }, { status: 400 });

    const user = await context.env.DB.prepare(
      "SELECT id, name, is_active FROM users WHERE card_token = ?",
    )
      .bind(token)
      .first<any>();
    if (!user)
      return Response.json({ error: "Kartu tidak dikenali" }, { status: 404 });
    if (!user.is_active)
      return Response.json({ error: "Kartu dinonaktifkan" }, { status: 403 });

    const now = Math.floor(Date.now() / 1000);
    const { date, time } = jakartaParts();

    const setting = await context.env.DB.prepare(
      "SELECT value FROM settings WHERE key = 'attendance_deadline'",
    ).first<any>();
    const deadline = setting?.value || "09:00";

    const existing = await context.env.DB.prepare(
      "SELECT id, check_in, check_out, updated_at FROM attendance_logs WHERE user_id = ? AND work_date = ?",
    )
      .bind(user.id, date)
      .first<any>();

    // Anti scan ganda: jeda minimal 60 detik
    if (existing && now - existing.updated_at < 60) {
      return Response.json(
        { success: false, mode: "cooldown", user: user.name, error: "Baru saja discan, tunggu 1 menit" },
        { status: 409 },
      );
    }

    // Sudah check-in → check-out
    if (existing?.check_in && !existing.check_out) {
      await context.env.DB.prepare(
        "UPDATE attendance_logs SET check_out = ?, updated_at = ? WHERE id = ?",
      )
        .bind(now, now, existing.id)
        .run();
      return Response.json({
        success: true, mode: "checkout", user: user.name, time,
      });
    }

    // Sudah lengkap hari ini
    if (existing?.check_in && existing.check_out) {
      return Response.json(
        { success: false, mode: "done", user: user.name, error: "Sudah absen lengkap hari ini" },
        { status: 409 },
      );
    }

    // Check-in baru
    const status = time > deadline ? "terlambat" : "hadir";
    await context.env.DB.prepare(
      `INSERT INTO attendance_logs (user_id, work_date, check_in, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
    )
      .bind(user.id, date, now, status, now, now)
      .run();

    return Response.json({
      success: true, mode: "checkin", user: user.name, time, status,
    });
  } catch (error) {
    return Response.json({ error: "Gagal memproses scan" }, { status: 500 });
  }
};
