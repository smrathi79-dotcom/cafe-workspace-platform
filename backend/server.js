require("dotenv").config();
const express = require("express");
const mysql = require("mysql2");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.json());

const db = mysql.createConnection({
  host: process.env.DB_HOST || "localhost",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "2015",
  database: process.env.DB_NAME || "cafe_db",
});

db.connect((err) => {
  if (err) {
    console.error("MYSQL connection failed:", err.message);
    return;
  }
  console.log("connected to MYSQL(cafe_db)");
});

// 1. Register User
app.post("/api/register", (req, res) => {
  const { name, email, mobile, password, role } = req.body;
  const userRole = role === "admin" ? "admin" : "user";
  const sql =
    "INSERT INTO users(name, email, mobile, password, role) VALUES (?, ?, ?, ?, ?)";
  db.query(sql, [name, email, mobile, password, userRole], (err, result) => {
    if (err) {
      if (err.code === "ER_DUP_ENTRY") {
        return res.status(400).json({ message: "Email already exists" });
      }
      return res.status(500).json({ message: err.message });
    }
    res.status(201).json({
      message: "Registered Successfully",
      user: { id: result.insertId, name, email, mobile, role: userRole },
    });
  });
});

// 2. Login User
app.post("/login/request", (req, res) => {
  const { email, password } = req.body;
  const sql =
    "SELECT id, name, email, mobile, role FROM users WHERE email = ? AND password = ?";
  db.query(sql, [email, password], (err, rows) => {
    if (err) return res.status(500).json({ message: err.message });
    if (rows.length === 0) {
      return res.status(401).json({ message: "Invalid email or password" });
    }
    res.json({ message: "Login Successful", user: rows[0] });
  });
});

// 3. Get Menu Items
app.get("/api/menu", (req, res) => {
  db.query("SELECT * FROM menu_items", (err, rows) => {
    if (err) return res.status(500).json({ message: err.message });
    res.json(rows);
  });
});

// 3b. Add Menu Item (Admin)
app.post("/api/menu", (req, res) => {
  const { name, category, price, description } = req.body;
  if (!name || price === undefined) {
    return res.status(400).json({ message: "Name and price are required" });
  }
  const sqlWithCategory =
    "INSERT INTO menu_items (name, category, price, description) VALUES (?, ?, ?, ?)";
  db.query(
    sqlWithCategory,
    [name, category || "Mains", price, description || ""],
    (err, result) => {
      if (!err) {
        return res.status(201).json({
          id: result.insertId,
          name,
          category: category || "Mains",
          price,
          description: description || "",
        });
      }
      const sqlBasic =
        "INSERT INTO menu_items (name, price, description) VALUES (?, ?, ?)";
      db.query(sqlBasic, [name, price, description || ""], (err2, result2) => {
        if (err2) return res.status(500).json({ message: err2.message });
        res.status(201).json({
          id: result2.insertId,
          name,
          price,
          description: description || "",
        });
      });
    }
  );
});

// 3c. Delete Menu Item (Admin)
app.delete("/api/menu/:id", (req, res) => {
  const { id } = req.params;
  db.query("DELETE FROM menu_items WHERE id = ?", [id], (err, result) => {
    if (err) return res.status(500).json({ message: err.message });
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Menu item not found" });
    }
    res.json({ message: "Menu item deleted" });
  });
});

// 4. Place an Order (User) - PAYMENT serthu
app.post("/api/orders", async (req, res) => {
  let { user_id, customer_email, customer_name, customer_mobile, email, items, total_amount, payment_method } = req.body;
  const itemsString = typeof items === "string" ? items : JSON.stringify(items);
  const searchEmail = customer_email || email;

  try {
    if (searchEmail) {
      const [rows] = await db.promise().query("SELECT id FROM users WHERE email = ?", [searchEmail]);
      if (rows.length > 0) user_id = rows[0].id;
    }
  } catch (e) { console.log("user lookup failed", e.message); }

  const payMethod = payment_method || "COD";
  const payStatus = payMethod === "COD" ? "Pending" : "Paid";

  const sql =
    "INSERT INTO orders (user_id, customer_name, customer_email, customer_mobile, items, total_amount, payment_method, payment_status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)";
  db.query(sql, [user_id, customer_name || null, searchEmail || null, customer_mobile || null, itemsString, total_amount, payMethod, payStatus], (err, result) => {
    if (err) return res.status(500).json({ message: err.message });
    res.status(201).json({
      message: "Order placed successfully",
      orderId: result.insertId,
      order_id: result.insertId,
      status: "Pending",
      payment_method: payMethod,
      payment_status: payStatus,
    });
  });
});

// 5. Get ONLY Logged-in User's Orders - FAIL AAGATHU VERSION
app.get("/api/orders/user/:userId", (req, res) => {
  const { userId } = req.params;
  const sql =
    "SELECT *, order_id AS id FROM orders WHERE user_id = ? ORDER BY created_at DESC";
  db.query(sql, [userId], (err, rows) => {
    if (err) return res.status(500).json({ message: err.message });
    res.json(rows);
  });
});

// 6. Get ALL Orders - FAIL AAGATHU VERSION - orders.* use panniten
app.get("/api/orders/all", (req, res) => {
  const sql = `
    SELECT 
      orders.*,
      orders.order_id AS order_id,
      users.name AS user_name,
      users.email AS user_email,
      users.mobile AS user_mobile
    FROM orders
    LEFT JOIN users ON orders.user_id = users.id
    ORDER BY orders.created_at DESC
  `;
  db.query(sql, (err, rows) => {
    if (err) return res.status(500).json({ message: err.message });
    const fixed = rows.map(r => ({
      ...r,
      customer_name: r.customer_name || r.user_name || "-",
      customer_email: r.customer_email || r.user_email || "-",
      customer_mobile: r.customer_mobile || r.user_mobile || "-",
    }));
    res.json(fixed);
  });
});

// 7. Update Order Status (Admin)
app.put("/api/orders/:id/status", (req, res) => {
  const { id } = req.params;
  const { status } = req.body;
  const allowed = ["Pending", "Preparing", "Completed", "Received", "Cancelled"];
  if (!allowed.includes(status)) {
    return res.status(400).json({ message: "Invalid status value" });
  }
  db.query(
    "UPDATE orders SET status = ? WHERE order_id = ?",
    [status, id],
    (err, result) => {
      if (err) return res.status(500).json({ message: err.message });
      if (result.affectedRows === 0) {
        return res.status(404).json({ message: "Order not found" });
      }
      res.json({ message: "Status updated", status });
    }
  );
});

// 8. Cancel Order - User + Admin - Reason kandippa venum + Fallback
app.put("/api/orders/:id/cancel", (req, res) => {
  const { id } = req.params;
  const { reason, cancelled_by } = req.body;

  db.query("SELECT status FROM orders WHERE order_id = ?", [id], (err, rows) => {
    if (err) return res.status(500).json({ message: err.message });
    if (rows.length === 0) return res.status(404).json({ message: "Order not found" });

    const currentStatus = rows[0].status;

    // USER RULE: Pending la mattum, Reason kandippa venum
    if (cancelled_by === "user") {
      if (currentStatus !== "Pending") {
        return res.status(400).json({ message: "Order is already " + currentStatus + ", cannot cancel now. Kitchen started preparing!" });
      }
      if (!reason || reason.trim() === "") {
        return res.status(400).json({ message: "Please provide a reason to cancel your order" });
      }
    }

    // ADMIN RULE: Reason kandippa venum
    if (cancelled_by === "admin") {
      if (!reason || reason.trim() === "") {
        return res.status(400).json({ message: "Admin must provide a valid reason to cancel" });
      }
      if (currentStatus === "Completed" || currentStatus === "Received" || currentStatus === "Cancelled") {
        return res.status(400).json({ message: "Cannot cancel " + currentStatus + " order" });
      }
    }

    const finalReason = reason;
    // First try with cancel columns, illana status mattum update pannu
    db.query(
      "UPDATE orders SET status = 'Cancelled', cancel_reason = ?, cancelled_by = ?, cancelled_at = NOW() WHERE order_id = ?",
      [finalReason, cancelled_by, id],
      (err2, result) => {
        if (!err2) {
          return res.json({ message: "Order cancelled successfully", reason: finalReason });
        }
        // Column illana - fallback: status mattum update pannu
        console.log("Cancel with reason failed, fallback to status only:", err2.message);
        db.query(
          "UPDATE orders SET status = 'Cancelled' WHERE order_id = ?",
          [id],
          (err3) => {
            if (err3) return res.status(500).json({ message: err3.message });
            res.json({ message: "Order cancelled successfully", reason: finalReason });
          }
        );
      }
    );
  });
});

// 9. Wishlist - DB la Store Pannum
// GET Wishlist - User oda Wishlist ah edukkum
app.get("/api/wishlist/:userId", (req, res) => {
  const { userId } = req.params;
  db.query("SELECT * FROM wishlist WHERE user_id = ? ORDER BY created_at DESC", [userId], (err, rows) => {
    if (err) return res.status(500).json({ message: err.message });
    res.json(rows);
  });
});

// TOGGLE Wishlist - Irentha Remove, Illana Add
app.post("/api/wishlist/toggle", (req, res) => {
  const { user_id, item_id, item_name, item_price, item_category } = req.body;
  if (!user_id || !item_id) {
    return res.status(400).json({ message: "user_id and item_id required" });
  }

  db.query("SELECT * FROM wishlist WHERE user_id = ? AND item_id = ?", [user_id, item_id], (err, rows) => {
    if (err) return res.status(500).json({ message: err.message });
    if (rows.length > 0) {
      // Already irukku - Remove pannu
      db.query("DELETE FROM wishlist WHERE user_id = ? AND item_id = ?", [user_id, item_id], (err2) => {
        if (err2) return res.status(500).json({ message: err2.message });
        res.json({ wishlisted: false, message: "Removed from wishlist" });
      });
    } else {
      // Illa - Add pannu
      db.query(
        "INSERT INTO wishlist (user_id, item_id, item_name, item_price, item_category) VALUES (?,?,?,?,?)",
        [user_id, item_id, item_name, item_price, item_category],
        (err2) => {
          if (err2) return res.status(500).json({ message: err2.message });
          res.json({ wishlisted: true, message: "Added to wishlist" });
        }
      );
    }
  });
});

// 10. REVIEW & RATINGS - FIXED with Number()
app.post("/api/reviews", (req, res) => {
  const { order_id, user_id, item_id, item_name, rating, comment } = req.body;
  if (!order_id || !user_id || !rating) {
    return res.status(400).json({ message: "Order, User, Rating required" });
  }
  db.query(
    "INSERT INTO reviews (order_id, user_id, item_id, item_name, rating, comment) VALUES (?,?,?,?,?,?) ON DUPLICATE KEY UPDATE rating=?, comment=?",
    [Number(order_id), Number(user_id), item_id ? Number(item_id) : null, item_name || null, Number(rating), comment || "", Number(rating), comment || ""],
    (err) => {
      if (err) return res.status(500).json({ message: err.message });
      res.json({ message: "Review saved" });
    }
  );
});

// GET Reviews by User
app.get("/api/reviews/user/:userId", (req, res) => {
  const { userId } = req.params;
  db.query("SELECT * FROM reviews WHERE user_id = ? ORDER BY created_at DESC", [userId], (err, rows) => {
    if (err) return res.status(500).json({ message: err.message });
    res.json(rows);
  });
});

// GET Average Rating by Item
app.get("/api/reviews/item/:itemId", (req, res) => {
  const { itemId } = req.params;
  db.query("SELECT AVG(rating) as avgRating, COUNT(*) as total FROM reviews WHERE item_id = ?", [itemId], (err, rows) => {
    if (err) return res.status(500).json({ message: err.message });
    res.json(rows[0]);
  });
});

// 10b. GET ALL Reviews - PUBLIC - Login illama kooda paaka mudiyum
app.get("/api/reviews/all", (req, res) => {
  const sql = `
    SELECT reviews.*, users.name AS user_name
    FROM reviews
    LEFT JOIN users ON reviews.user_id = users.id
    ORDER BY reviews.created_at DESC
  `;
  db.query(sql, (err, rows) => {
    if (err) return res.status(500).json({ message: err.message });
    res.json(rows);
  });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});