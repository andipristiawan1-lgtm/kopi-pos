export const onRequestPost: PagesFunction<{ DB: D1Database }> = async (
  context,
) => {
  try {
    let isStaff = false;
    const cookie = context.request.headers.get("Cookie");
    const match = cookie?.match(/session_token=([^;]+)/);
    if (match) {
      const session = await context.env.DB.prepare(
        "SELECT u.role FROM sessions s JOIN users u ON s.user_id = u.id WHERE s.id = ?",
      )
        .bind(match[1])
        .first<{ role: string }>();
      isStaff = session?.role === "owner" || session?.role === "cashier";
    }

    const body: any = await context.request.json();

    const customerPhone = String(body.customerPhone || "").replace(/\D/g, "");
    if (!isStaff && (customerPhone.length < 8 || customerPhone.length > 15)) {
      return Response.json(
        { error: "Nomor WhatsApp wajib diisi dengan format yang benar" },
        { status: 400 },
      );
    }

    if (!body.items || body.items.length === 0) {
      return Response.json({ error: "Keranjang kosong" }, { status: 400 });
    }
    if (body.orderType === "dine_in" && !body.tableNumber) {
      return Response.json(
        { error: "Nomor meja wajib diisi" },
        { status: 400 },
      );
    }

    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, "");
    const randomStr = Math.floor(Math.random() * 1000)
      .toString()
      .padStart(3, "0");
    const orderNumber = `KOPI-${dateStr}-${randomStr}`;
    const now = Math.floor(Date.now() / 1000);

    // 1. Validasi Harga
    let subtotal = 0;
    const menuIds = body.items.map((i: any) => i.menuItemId);
    const placeholders = menuIds.map(() => "?").join(",");
    const { results: dbMenus } = await context.env.DB.prepare(
      `SELECT id, price, name FROM menu_items WHERE id IN (${placeholders})`,
    )
      .bind(...menuIds)
      .all();
    const menuMap = new Map(dbMenus.map((m: any) => [m.id, m]));

    for (const item of body.items) {
      const dbMenu: any = menuMap.get(item.menuItemId);
      if (!dbMenu)
        throw new Error(`Menu ID ${item.menuItemId} tidak ditemukan`);
      subtotal += dbMenu.price * item.quantity;
    }

    // 2. Kode Unik (jika non-cash)
    let uniqueCode = 0;
    const allowedPayments = ["cash", "transfer", "ewallet", "qris"];
    const paymentMethod = allowedPayments.includes(body.paymentMethod)
      ? body.paymentMethod
      : "cash";
    if (paymentMethod !== "cash") {
      uniqueCode = Math.floor(Math.random() * 999) + 1;
    }
    const totalAmount = subtotal + uniqueCode;

    // 3. Cek meja aktif (jika dine_in)
    let existingOrder = null;
    if (body.orderType === "dine_in" && body.tableNumber) {
      const table = await context.env.DB.prepare(
        "SELECT status FROM tables WHERE table_number = ?",
      )
        .bind(body.tableNumber)
        .first<{ status: string }>();

      if (!table) {
        return Response.json({ error: "Meja tidak ditemukan" }, { status: 400 });
      }

      if (!isStaff && table.status !== "available") {
        return Response.json(
          { error: `Meja ${body.tableNumber} sedang digunakan atau dibooking` },
          { status: 409 },
        );
      }

      if (isStaff) {
        existingOrder = await context.env.DB.prepare(
          `SELECT id, order_number FROM orders
           WHERE table_number = ? AND order_type = 'dine_in'
           AND status IN ('pending', 'preparing', 'ready') LIMIT 1`,
        )
          .bind(body.tableNumber)
          .first<any>();
      }
    }

    let orderId = 0;
    let finalOrderNumber = orderNumber;

    if (existingOrder) {
      // SKENARIO A: TAMBAH PESANAN KE TAGIHAN MEJA
      orderId = existingOrder.id;
      finalOrderNumber = existingOrder.order_number; // <-- GUNAKAN NOMOR ASLI

      // Update total_amount di tabel orders
      await context.env.DB.prepare(
        `
        UPDATE orders SET total_amount = total_amount + ?, updated_at = ? WHERE id = ?
      `,
      )
        .bind(totalAmount, now, orderId)
        .run();
    } else {
      // SKENARIO B: BUAT TAGIHAN BARU
           // Buat tagihan baru
      const insertOrder = await context.env.DB.prepare(`
        INSERT INTO orders (
          order_number, order_type, table_number, customer_name, customer_phone, 
          status, total_amount, payment_method, unique_code, created_at, updated_at
        )
        VALUES (?, ?, ?, ?, ?, 'pending', ?, ?, ?, ?, ?)
      `).bind(
        orderNumber,           // 1. order_number
        body.orderType,        // 2. order_type
        body.tableNumber || null, // 3. table_number
        body.customerName || "Pelanggan", // 4. customer_name
        body.customerPhone || null,       // 5. customer_phone
        totalAmount,           // 6. total_amount
        paymentMethod,         // 7. payment_method
        uniqueCode,            // 8. unique_code
        now,                   // 9. created_at
        now                    // 10. updated_at
      ).run();

      if (!insertOrder.success) throw new Error("Gagal insert order");

      const getOrder = await context.env.DB.prepare(
        "SELECT id FROM orders WHERE order_number = ?",
      )
        .bind(orderNumber)
        .first<any>();
      orderId = getOrder.id;

      // Update status meja jadi 'occupied'
      if (body.orderType === "dine_in" && body.tableNumber) {
        await context.env.DB.prepare(
          "UPDATE tables SET status = 'occupied' WHERE table_number = ?",
        )
          .bind(body.tableNumber)
          .run();
      }
    }

    // 4. Insert order items
    const itemStatements = [];
    for (const item of body.items) {
      const dbMenu: any = menuMap.get(item.menuItemId);
      itemStatements.push(
        context.env.DB.prepare(
          `
          INSERT INTO order_items (order_id, menu_item_id, menu_item_name, quantity, price_at_time, subtotal, kitchen_status, is_additional)
          VALUES (?, ?, ?, ?, ?, ?, 'pending', 0)
        `,
        ).bind(
          orderId,
          item.menuItemId,
          dbMenu.name,
          item.quantity,
          dbMenu.price,
          dbMenu.price * item.quantity,
        ),
      );
    }
    if (itemStatements.length > 0) await context.env.DB.batch(itemStatements);

    return Response.json({
      success: true,
      orderNumber: finalOrderNumber,
      totalAmount,
      paymentMethod,
    });
  } catch (error) {
    return Response.json(
      { error: "Gagal membuat pesanan", details: String(error) },
      { status: 500 },
    );
  }
};
