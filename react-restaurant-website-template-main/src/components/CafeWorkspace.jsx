import React, { useState, useEffect } from "react";
import axios from "axios";
import { useAuth } from "../context/AuthContext";

const API_BASE = "http://localhost:5000";

const SIGNATURE_MENU = [
  { id: 101, name: "Truffle Mushroom Risotto", category: "Mains", price: 420, description: "Creamy arborio rice, wild mushrooms, aged parmesan & white truffle oil." },
  { id: 102, name: "Herb-Crusted Grilled Salmon", category: "Mains", price: 560, description: "Pan-seared Norwegian salmon, lemon butter glaze & roasted asparagus." },
  { id: 103, name: "Smoked Paneer Tikka Platter", category: "Starters", price: 290, description: "Char-grilled cottage cheese marinated in saffron yogurt & house spices." },
  { id: 104, name: "Crispy Calamari Rings", category: "Starters", price: 340, description: "Golden fried calamari served with roasted garlic aioli & lemon wedge." },
  { id: 105, name: "Classic Tiramisu", category: "Desserts", price: 240, description: "Espresso-soaked savoiardi layered with mascarpone cream & cocoa." },
  { id: 106, name: "Belgian Chocolate Lava Cake", category: "Desserts", price: 260, description: "Warm molten dark chocolate cake with Madagascar vanilla bean ice cream." },
  { id: 107, name: "Artisan Cold Brew Tonic", category: "Beverages", price: 180, description: "18-hour single-origin cold brew poured over sparkling tonic & orange peel." },
  { id: 108, name: "Saffron Rose Pistachio Latte", category: "Beverages", price: 210, description: "Velvety steamed milk infused with Kashmiri saffron, rose & crushed pistachio." },
];

const CATEGORIES = ["All", "Starters", "Mains", "Desserts", "Beverages"];

const CafeWorkspace = () => {
  const { user, openLogin } = useAuth();

  const [menu, setMenu] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [cart, setCart] = useState([]);
  const [orderMsg, setOrderMsg] = useState("");
  const [orders, setOrders] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(false);

  // Wishlist - Guest + Logged-in User
  const [wishlist, setWishlist] = useState(() => {
    try {
      const saved = localStorage.getItem("guest_wishlist");
      return saved ? JSON.parse(saved) : [];
    } catch { return []; }
  });
  const [showWishlistOnly, setShowWishlistOnly] = useState(false);

  // PAYMENT - COD = Cash on Delivery
  const [paymentMethod, setPaymentMethod] = useState("COD");

  // REVIEW & RATINGS
  const [showReviewFor, setShowReviewFor] = useState(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");
  const [reviewedOrders, setReviewedOrders] = useState([]);

  // PUBLIC REVIEWS - Everyone can see, no login needed
  const [publicReviews, setPublicReviews] = useState([]);

  const fetchMenu = async () => {
    try {
      const res = await axios.get(`${API_BASE}/api/menu`);
      if (Array.isArray(res.data) && res.data.length > 0) {
        setMenu(res.data);
      } else {
        setMenu(SIGNATURE_MENU);
      }
    } catch {
      setMenu(SIGNATURE_MENU);
    }
  };

  // Fetch ALL Public Reviews
  const fetchPublicReviews = async () => {
    try {
      const res = await axios.get(`${API_BASE}/api/reviews/all`);
      setPublicReviews(Array.isArray(res.data) ? res.data : []);
    } catch { setPublicReviews([]); }
  };

  const fetchOrders = async (activeUser) => {
    if (!activeUser) return;
    setLoadingOrders(true);
    try {
      const resAll = await axios.get(`${API_BASE}/api/orders/all`);
      const all = Array.isArray(resAll.data) ? resAll.data : [];
      if (activeUser.role === "admin") {
        setOrders(all);
      } else {
        const userEmail = (activeUser.email || "").toLowerCase().trim();
        const userId = String(activeUser.id || "");
        const myOrders = all.filter((o) => {
          const oEmail = (o.customer_email || o.order_customer_email || "").toLowerCase().trim();
          const oUserId = String(o.user_id || "");
          const isMine = (userEmail && oEmail === userEmail) || (userId && oUserId === userId);
          if (!isMine) return false;
          if (o.status === "Cancelled") return false;
          return true;
        });
        setOrders(myOrders);
      }
    } catch {
      setOrders([]);
    } finally {
      setLoadingOrders(false);
    }
  };

  const fetchWishlist = async (activeUser) => {
    let guest = [];
    try { guest = JSON.parse(localStorage.getItem("guest_wishlist") || "[]"); } catch { guest = []; }
    if (activeUser?.id && guest.length > 0) {
      for (let g of guest) {
        try {
          await axios.post(`${API_BASE}/api/wishlist/toggle`, {
            user_id: activeUser.id, item_id: g.id, item_name: g.name, item_price: g.price, item_category: g.category,
          });
        } catch {}
      }
      localStorage.removeItem("guest_wishlist");
    }
    if (!activeUser?.id) { setWishlist(guest); return; }
    try {
      const res = await axios.get(`${API_BASE}/api/wishlist/${activeUser.id}`);
      const mapped = (res.data || []).map((w) => ({
        id: w.item_id, name: w.item_name, price: w.item_price, category: w.item_category, description: w.item_description || "",
      }));
      setWishlist(mapped);
    } catch { setWishlist(guest); }
  };

  const fetchMyReviews = async (activeUser) => {
    if (!activeUser?.id) { setReviewedOrders([]); return; }
    try {
      const res = await axios.get(`${API_BASE}/api/reviews/user/${activeUser.id}`);
      setReviewedOrders((res.data || []).map((r) => r.order_id));
    } catch { setReviewedOrders([]); }
  };

  useEffect(() => {
    fetchMenu();
    fetchPublicReviews();
    if (localStorage.getItem("show_wishlist") === "true") {
      setShowWishlistOnly(true);
      localStorage.removeItem("show_wishlist");
    }
  }, []);

  useEffect(() => {
    if (user) {
      fetchOrders(user);
      fetchWishlist(user);
      fetchMyReviews(user);
    } else {
      setOrders([]);
      setReviewedOrders([]);
      try {
        const guest = JSON.parse(localStorage.getItem("guest_wishlist") || "[]");
        setWishlist(guest);
      } catch { setWishlist([]); }
    }
  }, [user]);

  useEffect(() => {
    const openWishlist = () => {
      setShowWishlistOnly(true);
      localStorage.removeItem("show_wishlist");
    };
    window.addEventListener("open-wishlist", openWishlist);
    return () => window.removeEventListener("open-wishlist", openWishlist);
  }, []);

  const baseMenu = showWishlistOnly ? wishlist : menu;

  const filteredMenu =
    selectedCategory === "All"
      ? baseMenu
      : baseMenu.filter(
          (item) =>
            (item.category || "Mains").toLowerCase() ===
            selectedCategory.toLowerCase()
        );

  // Overall Average Rating - Public
  const avgRating = publicReviews.length > 0
    ? (publicReviews.reduce((s, r) => s + Number(r.rating || 0), 0) / publicReviews.length).toFixed(1)
    : "0.0";

  // Average Rating for a specific Item
  const getItemRating = (itemId) => {
    const list = publicReviews.filter((r) => String(r.item_id) === String(itemId));
    if (list.length === 0) return null;
    return (list.reduce((s, r) => s + Number(r.rating || 0), 0) / list.length).toFixed(1);
  };

  const toggleWishlist = async (item) => {
    if (!user) {
      setWishlist((prev) => {
        const isThere = prev.find((w) => w.id === item.id);
        let updated;
        if (isThere) updated = prev.filter((w) => w.id !== item.id);
        else updated = [...prev, item];
        localStorage.setItem("guest_wishlist", JSON.stringify(updated));
        return updated;
      });
      window.dispatchEvent(new Event("wishlist-updated"));
      return;
    }
    try {
      await axios.post(`${API_BASE}/api/wishlist/toggle`, {
        user_id: user.id, item_id: item.id, item_name: item.name, item_price: item.price, item_category: item.category,
      });
      setWishlist((prev) => {
        const isThere = prev.find((w) => w.id === item.id);
        if (isThere) return prev.filter((w) => w.id !== item.id);
        return [...prev, item];
      });
      window.dispatchEvent(new Event("wishlist-updated"));
    } catch {
      alert("Failed to update wishlist");
    }
  };

  const addToCart = (item) => {
    setOrderMsg("");
    setCart((prev) => {
      const existing = prev.find((c) => c.item.id === item.id);
      if (existing) {
        return prev.map((c) => c.item.id === item.id ? { ...c, qty: c.qty + 1 } : c);
      }
      return [...prev, { item, qty: 1 }];
    });
  };

  const updateQty = (itemId, delta) => {
    setCart((prev) =>
      prev.map((c) => (c.item.id === itemId ? { ...c, qty: c.qty + delta } : c)).filter((c) => c.qty > 0)
    );
  };

  const totalAmount = cart.reduce((sum, entry) => sum + Number(entry.item.price) * entry.qty, 0);

  // Place Order with Payment
  const handlePlaceOrder = async () => {
    if (!user) { openLogin(); return; }
    if (cart.length === 0) { setOrderMsg("Please add items from the menu first."); return; }
    const formattedItems = cart.map((c) => ({ id: c.item.id, name: c.item.name, price: Number(c.item.price), qty: c.qty }));
    try {
      await axios.post(`${API_BASE}/api/orders`, {
        user_id: user.id,
        customer_name: user.name,
        customer_email: user.email,
        customer_mobile: user.mobile,
        email: user.email,
        items: formattedItems,
        total_amount: totalAmount,
        payment_method: paymentMethod,
      });
      setCart([]);
      if (paymentMethod === "COD") setOrderMsg("Order placed! Pay on Delivery 💵 - Pay cash when your order arrives");
      else setOrderMsg(`Payment Successful via ${paymentMethod}! Order placed ✅`);
      fetchOrders(user);
    } catch (err) {
      setOrderMsg(err?.response?.data?.message || "Failed to place order.");
    }
  };

  // Submit Review
  const handleSubmitReview = async () => {
    if (!showReviewFor || !user) return;
    try {
      const ord = orders.find((o) => (o.order_id ?? o.id) === showReviewFor);
      let firstItem = {};
      try { const p = typeof ord.items === "string" ? JSON.parse(ord.items) : ord.items; firstItem = Array.isArray(p) ? p[0] || {} : {}; } catch {}
      await axios.post(`${API_BASE}/api/reviews`, {
        order_id: showReviewFor,
        user_id: user.id,
        item_id: firstItem.id || null,
        item_name: firstItem.name || "",
        rating: reviewRating,
        comment: reviewComment,
      });
      alert("Thanks for your Review! ❤️");
      setReviewedOrders((prev) => [...prev, showReviewFor]);
      setShowReviewFor(null);
      setReviewComment("");
      fetchPublicReviews();
    } catch (err) {
      alert(err?.response?.data?.message || "Failed to save review");
    }
  };

  const handleCancelOrder = async (ord) => {
    const oid = ord.order_id ?? ord.id;
    const isAdmin = user?.role === "admin";
    if (isAdmin) {
      const reason = window.prompt("Admin Cancel Reason - Please enter a valid reason (Ex: Out of stock / Kitchen issue):");
      if (!reason || reason.trim() === "") return;
      try {
        await axios.put(`${API_BASE}/api/orders/${oid}/cancel`, { cancelled_by: "admin", reason: reason });
        alert("Order cancelled by admin");
        fetchOrders(user);
      } catch (e) { alert(e.response?.data?.message || "Cannot cancel this order"); }
    } else {
      const reason = window.prompt("Why are you cancelling? Please enter a reason (Ex: Wrong item ordered):");
      if (!reason || reason.trim() === "") return;
      try {
        await axios.put(`${API_BASE}/api/orders/${oid}/cancel`, { cancelled_by: "user", reason: reason });
        alert("Order cancelled");
        setOrders((prev) => prev.filter((o) => (o.order_id ?? o.id) !== oid));
      } catch (e) { alert(e.response?.data?.message || "Cannot cancel now"); }
    }
  };

  const renderItemsSummary = (rawItems) => {
    try {
      const parsed = typeof rawItems === "string" ? JSON.parse(rawItems) : rawItems;
      if (Array.isArray(parsed)) return parsed.map((i) => `${i.name} x${i.qty || 1}`).join(", ");
      return String(rawItems);
    } catch { return String(rawItems); }
  };

  return (
    <section id="menu" className="section-padding bg-background text-foreground">
      <div className="container-width">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <h2 className="text-3xl md:text-5xl font-playfair font-bold mb-3">
            Our Signature <span className="text-primary">Menu</span>
          </h2>
          <div className="w-20 h-1 bg-primary mx-auto mb-4" />
          <p className="text-muted-foreground">Freshly prepared dishes crafted with seasonal ingredients and authentic flavors.</p>
          {/* PUBLIC OVERALL RATING - Visible to everyone */}
          {publicReviews.length > 0 && (
            <div className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-full bg-amber-500/10 border border-amber-500/30">
              <span className="text-amber-400 text-lg">⭐ {avgRating} / 5</span>
              <span className="text-sm text-zinc-300">Based on {publicReviews.length} Verified Reviews</span>
            </div>
          )}
        </div>

        <div className="flex justify-center gap-3 mb-4">
          <button type="button" onClick={() => setShowWishlistOnly(false)} className={`px-4 py-2 rounded-full text-sm font-medium cursor-pointer ${!showWishlistOnly ? "bg-amber-500 text-black font-bold" : "bg-zinc-900 border border-zinc-800 text-zinc-300"}`}>All Dishes</button>
          <button type="button" onClick={() => setShowWishlistOnly(true)} className={`px-4 py-2 rounded-full text-sm font-medium cursor-pointer ${showWishlistOnly ? "bg-amber-500 text-black font-bold" : "bg-zinc-900 border border-zinc-800 text-zinc-300"}`}>My Wishlist ❤️ ({wishlist.length})</button>
        </div>

        <div className="flex flex-wrap justify-center gap-3 mb-10">
          {CATEGORIES.map((cat) => (
            <button key={cat} type="button" onClick={() => setSelectedCategory(cat)} className={`px-5 py-2 rounded-full text-sm font-medium transition cursor-pointer ${selectedCategory === cat ? "bg-primary text-primary-foreground shadow-md" : "bg-zinc-900 border border-zinc-800 text-zinc-300 hover:border-primary/50"}`}>{cat}</button>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-14">
          <div className="lg:col-span-2">
            {filteredMenu.length === 0 && showWishlistOnly ? (
              <p className="text-sm text-zinc-400 p-6 rounded-xl border border-zinc-800 bg-zinc-900/90">No favourites yet. Click the 🤍 Heart on your favourite dish to save it here ❤️</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                {filteredMenu.map((item) => {
                  const itemRating = getItemRating(item.id);
                  return (
                  <div key={item.id} className="p-5 rounded-xl border border-zinc-800 bg-zinc-900/90 hover:border-amber-500/40 transition flex flex-col justify-between gap-4">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="font-playfair font-bold text-lg text-white">{item.name}</h4>
                        <span className="text-xs px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-300">{item.category || "Special"}</span>
                      </div>
                      {item.description && <p className="text-xs text-zinc-400 mt-2 leading-relaxed">{item.description}</p>}
                      {itemRating && <p className="text-xs text-amber-400 mt-2">⭐ {itemRating} / 5 - Verified Rating</p>}
                    </div>
                    <div className="flex items-center justify-between pt-3 border-t border-zinc-800/80">
                      <span className="text-amber-400 font-bold text-lg">₹{Number(item.price).toFixed(2)}</span>
                      <div className="flex items-center gap-2">
                        <button type="button" onClick={() => toggleWishlist(item)} className="text-xl cursor-pointer hover:scale-125 transition" title="Add to Wishlist">{wishlist.find((w) => w.id === item.id) ? "❤️" : "🤍"}</button>
                        <button type="button" onClick={() => addToCart(item)} className="px-4 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-semibold text-sm transition cursor-pointer">+ Add</button>
                      </div>
                    </div>
                  </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="p-6 rounded-xl border border-amber-500/30 bg-zinc-900 h-fit sticky top-24">
            <h3 className="text-xl font-playfair font-bold mb-4 text-amber-400">Your Order</h3>
            {cart.length === 0 ? (
              <p className="text-sm text-zinc-400">Cart is empty. Select dishes from the menu to start ordering.</p>
            ) : (
              <div className="space-y-3">
                {cart.map(({ item, qty }) => (
                  <div key={item.id} className="flex items-center justify-between text-sm border-b border-zinc-800 pb-2">
                    <div><p className="font-medium text-white">{item.name}</p><p className="text-xs text-zinc-400">₹{Number(item.price)} × {qty}</p></div>
                    <div className="flex items-center gap-2">
                      <button type="button" onClick={() => updateQty(item.id, -1)} className="px-2 py-0.5 rounded bg-zinc-800 cursor-pointer">-</button>
                      <span>{qty}</span>
                      <button type="button" onClick={() => updateQty(item.id, 1)} className="px-2 py-0.5 rounded bg-zinc-800 cursor-pointer">+</button>
                    </div>
                  </div>
                ))}
                <div className="pt-2 flex items-center justify-between font-bold text-lg text-amber-400"><span>Total</span><span>₹{totalAmount.toFixed(2)}</span></div>

                {/* PAYMENT SECTION - COD = Cash on Delivery */}
                <div className="mt-2 p-3 rounded-lg bg-zinc-950 border border-zinc-800">
                  <p className="text-sm font-bold text-white mb-2">Payment Method</p>
                  <div className="space-y-2 text-sm">
                    {["COD", "UPI", "Card"].map((m) => (
                      <label key={m} className="flex items-center gap-2 cursor-pointer">
                        <input type="radio" name="payment" checked={paymentMethod === m} onChange={() => setPaymentMethod(m)} />
                        <span>{m === "COD" ? "💵 COD - Cash on Delivery" : m === "UPI" ? "📱 UPI (GPay / PhonePe)" : "💳 Card"}</span>
                      </label>
                    ))}
                  </div>
                  {paymentMethod === "COD" && <p className="text-xs text-zinc-400 mt-2">Pay cash when your order arrives. No payment needed now.</p>}
                  {paymentMethod !== "COD" && <p className="text-xs text-emerald-400 mt-2">Demo Payment - Pay ₹{totalAmount.toFixed(2)} - Click Place Order to Pay ✅</p>}
                </div>

                <button type="button" onClick={handlePlaceOrder} className="w-full mt-2 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-bold text-sm cursor-pointer">{user ? (paymentMethod === "COD" ? "Place Order" : `Pay ₹${totalAmount.toFixed(2)} & Place Order`) : "Login to Place Order"}</button>
              </div>
            )}
            {orderMsg && <p className="mt-4 text-sm text-amber-300">{orderMsg}</p>}
          </div>
        </div>

        {/* PUBLIC REVIEWS SECTION - Visible to everyone, even without login */}
        <div className="mb-14 p-6 rounded-xl border border-zinc-800 bg-zinc-900">
          <h3 className="text-2xl font-playfair font-bold mb-1 text-amber-400">What Our Customers Say</h3>
          <p className="text-sm text-zinc-400 mb-5">Real reviews from verified orders. No login needed to read them.</p>
          {publicReviews.length === 0 ? (
            <p className="text-sm text-zinc-400">No reviews yet. Be the first to order and share your experience!</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {publicReviews.map((r) => (
                <div key={r.id} className="p-4 rounded-xl bg-zinc-950 border border-zinc-800">
                  <div className="flex items-center justify-between mb-2">
                    <p className="font-bold text-white text-sm">{r.user_name || "Verified Customer"}</p>
                    <span className="text-xs text-amber-400">{"⭐".repeat(Number(r.rating || 0))} {r.rating}/5</span>
                  </div>
                  {r.item_name && <p className="text-xs text-zinc-400 mb-1">Ordered: {r.item_name}</p>}
                  {r.comment && <p className="text-sm text-zinc-300 leading-relaxed">"{r.comment}"</p>}
                  <p className="text-xs text-zinc-500 mt-2">Verified Order #{r.order_id} • {r.created_at ? new Date(r.created_at).toLocaleDateString() : ""}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {user && (
          <div className="p-6 rounded-xl border border-zinc-800 bg-zinc-900">
            <h3 className="text-xl font-bold mb-4 text-amber-400">{user.role === "admin" ? "All Customer Orders" : "My Orders"}</h3>
            {loadingOrders ? (
              <p className="text-zinc-400 text-sm">Loading orders...</p>
            ) : orders.length === 0 ? (
              <p className="text-zinc-400 text-sm">No orders yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-zinc-700 text-amber-300">
                      <th className="py-2 pr-4">Order ID</th>
                      <th className="py-2 pr-4">Items</th>
                      <th className="py-2 pr-4">Total</th>
                      <th className="py-2 pr-4">Status</th>
                      <th className="py-2 pr-4">Payment</th>
                      <th className="py-2 pr-4">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.map((ord) => {
                      const oid = ord.order_id ?? ord.id ?? 0;
                      const isAdmin = user?.role === "admin";
                      const canUserCancel = !isAdmin && ord.status === "Pending";
                      const canAdminCancel = isAdmin && (ord.status === "Pending" || ord.status === "Preparing");
                      const canReview = !isAdmin && (ord.status === "Completed" || ord.status === "Received") && !reviewedOrders.includes(oid);
                      const alreadyReviewed = !isAdmin && reviewedOrders.includes(oid);
                      return (
                        <tr key={oid} className="border-b border-zinc-800">
                          <td className="py-3 pr-4">#{oid}</td>
                          <td className="py-3 pr-4">{renderItemsSummary(ord.items)}</td>
                          <td className="py-3 pr-4 font-semibold text-amber-400">₹{Number(ord.total_amount).toFixed(2)}</td>
                          <td className="py-3 pr-4">
                            <span className="px-2.5 py-1 rounded bg-zinc-800 text-amber-300">{ord.status}</span>
                            {ord.status === "Cancelled" && ord.cancel_reason && <p className="text-xs text-red-400 mt-1">Cancelled by {ord.cancelled_by} - {ord.cancel_reason}</p>}
                          </td>
                          <td className="py-3 pr-4">
                            <span className="text-xs">{ord.payment_method || "COD"} - </span>
                            <span className={`text-xs font-semibold ${ord.payment_status === "Paid" ? "text-emerald-400" : "text-amber-300"}`}>{ord.payment_status || "Pending"}</span>
                          </td>
                          <td className="py-3 pr-4">
                            <div className="flex flex-wrap gap-2">
                              {canUserCancel && <button type="button" onClick={() => handleCancelOrder(ord)} className="px-3 py-1.5 rounded-lg bg-red-500 hover:bg-red-400 text-white font-semibold text-xs cursor-pointer">Cancel Order</button>}
                              {canAdminCancel && <button type="button" onClick={() => handleCancelOrder(ord)} className="px-3 py-1.5 rounded-lg bg-red-500 hover:bg-red-400 text-white font-semibold text-xs cursor-pointer">Cancel by Admin</button>}
                              {canReview && <button type="button" onClick={() => { setShowReviewFor(oid); setReviewRating(5); setReviewComment(""); }} className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-semibold text-xs cursor-pointer">⭐ Rate & Review</button>}
                              {alreadyReviewed && <span className="text-xs text-emerald-400">⭐ Reviewed</span>}
                              {!canUserCancel && !canAdminCancel && !canReview && !alreadyReviewed && ord.status === "Cancelled" && <span className="text-xs text-zinc-500">Cancelled</span>}
                              {!canUserCancel && !canAdminCancel && !canReview && !alreadyReviewed && ord.status === "Preparing" && !isAdmin && <span className="text-xs text-zinc-500">Kitchen Preparing...</span>}
                              {!canUserCancel && !canAdminCancel && !canReview && !alreadyReviewed && (ord.status === "Completed" || ord.status === "Received") && <span className="text-xs text-zinc-500">-</span>}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* REVIEW POPUP */}
        {showReviewFor && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
            <div className="bg-zinc-950 p-6 rounded-2xl w-full max-w-md border border-amber-500/30">
              <h3 className="text-lg font-bold text-amber-400 mb-1">Rate Your Order #{showReviewFor}</h3>
              <p className="text-xs text-zinc-400 mb-3">You can leave a review after your order is completed</p>
              <div className="flex gap-2 text-3xl mb-3">
                {[1, 2, 3, 4, 5].map((s) => (
                  <button key={s} type="button" onClick={() => setReviewRating(s)} className="cursor-pointer">{s <= reviewRating ? "⭐" : "☆"}</button>
                ))}
              </div>
              <textarea value={reviewComment} onChange={(e) => setReviewComment(e.target.value)} placeholder="How was the food? (Ex: Biryani was amazing!)" className="w-full p-3 rounded-lg bg-zinc-900 border border-zinc-700 text-sm mb-3" rows={3} />
              <div className="flex gap-2">
                <button type="button" onClick={handleSubmitReview} className="flex-1 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-bold text-sm cursor-pointer">Submit Review</button>
                <button type="button" onClick={() => setShowReviewFor(null)} className="px-4 py-2 rounded-lg border border-zinc-700 text-sm cursor-pointer">Cancel</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

export default CafeWorkspace;