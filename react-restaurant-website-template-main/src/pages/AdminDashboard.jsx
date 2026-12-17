import React, { useState, useEffect } from "react";
import axios from "axios";
import { Plus, Trash2, RefreshCw } from "lucide-react";
import Header from "../components/Header";
import Footer from "../components/Footer";
import { useAuth } from "../context/AuthContext";

const API_BASE = "http://localhost:5000";

const AdminDashboard = () => {
  const { user, openLogin } = useAuth();

  const [menu, setMenu] = useState([]);
  const [orders, setOrders] = useState([]);
  const [itemName, setItemName] = useState("");
  const [category, setCategory] = useState("Mains");
  const [price, setPrice] = useState("");
  const [description, setDescription] = useState("");
  const [statusMsg, setStatusMsg] = useState("");

  const loadData = async () => {
    try {
      const [menuRes, ordersRes] = await Promise.all([
        axios.get(`${API_BASE}/api/menu`),
        axios.get(`${API_BASE}/api/orders/all`),
      ]);
      setMenu(menuRes.data || []);
      setOrders(ordersRes.data || []);
    } catch {
      setStatusMsg("Could not sync with backend (localhost:5000).");
    }
  };

  useEffect(() => {
    if (user?.role === "admin") {
      loadData();
    }
  }, [user]);

  const handleAddMenuItem = async (e) => {
    e.preventDefault();
    setStatusMsg("");
    try {
      await axios.post(`${API_BASE}/api/menu`, {
        name: itemName,
        category,
        price: Number(price),
        description,
      });
      setItemName("");
      setPrice("");
      setDescription("");
      setStatusMsg("Menu item added!");
      loadData();
    } catch (err) {
      setStatusMsg(err?.response?.data?.message || "Failed to add menu item.");
    }
  };

  const handleDeleteMenuItem = async (id) => {
    try {
      await axios.delete(`${API_BASE}/api/menu/${id}`);
      loadData();
    } catch {
      setStatusMsg("Failed to delete menu item.");
    }
  };

  // ADMIN CANCEL - Reason oda Cancel pannum
  const handleCancelOrder = async (orderId) => {
    const reason = window.prompt("Admin Cancel Reason - Valid reason kudunga (Ex: Out of stock / Kitchen issue):");
    if (!reason || reason.trim() === "") {
      alert("Admin must provide a valid reason to cancel");
      return;
    }
    try {
      await axios.put(`${API_BASE}/api/orders/${orderId}/cancel`, {
        cancelled_by: "admin",
        reason: reason,
      });
      setStatusMsg("Order cancelled by admin");
      loadData();
    } catch (err) {
      setStatusMsg(err?.response?.data?.message || "Cannot cancel this order");
      alert(err?.response?.data?.message || "Cannot cancel this order");
    }
  };

  const handleOrderStatus = async (orderId, newStatus) => {
    // Dropdown la Cancelled select panna, Cancel API ku poganum - Reason oda
    if (newStatus === "Cancelled") {
      handleCancelOrder(orderId);
      return;
    }
    try {
      await axios.put(`${API_BASE}/api/orders/${orderId}/status`, {
        status: newStatus,
      });
      loadData();
    } catch {
      setStatusMsg("Failed to update order status.");
    }
  };

  if (!user || user.role !== "admin") {
    return (
      <div className="min-h-screen bg-background text-foreground flex flex-col">
        <Header />
        <main className="flex-1 flex flex-col items-center justify-center px-4 pt-28 pb-16 text-center">
          <h1 className="text-3xl font-playfair font-bold text-amber-400 mb-3">
            Admin Access Required
          </h1>
          <p className="text-muted-foreground mb-6">
            Please login with an Admin account to manage menu items and customer orders.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={openLogin}
              className="px-6 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-semibold cursor-pointer"
            >
              Login as Admin
            </button>
            <button
              type="button"
              onClick={openLogin}
              className="px-5 py-2.5 rounded-lg border border-amber-500/40 text-amber-400 hover:bg-amber-500/10 font-medium cursor-pointer"
            >
              Open Login Modal
            </button>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <Header />
      <main className="flex-1 container-width pt-28 pb-16 space-y-12">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl md:text-4xl font-playfair font-bold text-amber-400">
              Admin Dashboard
            </h1>
            <p className="text-sm text-muted-foreground">
              Manage RestoOne menu dishes and track live customer orders
            </p>
          </div>
          <button
            type="button"
            onClick={loadData}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-zinc-900 border border-zinc-700 hover:border-amber-500 text-sm cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            Refresh Data
          </button>
        </div>

        {statusMsg && (
          <p className="text-sm text-amber-300 bg-amber-500/10 border border-amber-500/30 rounded-lg px-4 py-2">
            {statusMsg}
          </p>
        )}

        {/* Add New Menu Dish */}
        <div className="p-6 rounded-2xl border border-zinc-800 bg-zinc-900/90">
          <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
            <Plus className="w-5 h-5 text-amber-400" />
            Add New Menu Item
          </h2>
          <form
            onSubmit={handleAddMenuItem}
            className="grid grid-cols-1 md:grid-cols-5 gap-4"
          >
            <input
              type="text"
              placeholder="Dish Name"
              value={itemName}
              onChange={(e) => setItemName(e.target.value)}
              required
              className="px-3.5 py-2.5 rounded-lg bg-zinc-950 border border-zinc-700 text-sm"
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="px-3.5 py-2.5 rounded-lg bg-zinc-950 border border-zinc-700 text-sm"
            >
              <option value="Starters">Starters</option>
              <option value="Mains">Mains</option>
              <option value="Desserts">Desserts</option>
              <option value="Beverages">Beverages</option>
            </select>
            <input
              type="number"
              placeholder="Price (₹)"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              required
              className="px-3.5 py-2.5 rounded-lg bg-zinc-950 border border-zinc-700 text-sm"
            />
            <input
              type="text"
              placeholder="Short description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="px-3.5 py-2.5 rounded-lg bg-zinc-950 border border-zinc-700 text-sm"
            />
            <button
              type="submit"
              className="py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-bold text-sm cursor-pointer"
            >
              Add Dish
            </button>
          </form>

          {/* Current Database Menu List */}
          {menu.length > 0 && (
            <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {menu.map((item) => (
                <div
                  key={item.id}
                  className="p-4 rounded-xl bg-zinc-950 border border-zinc-800 flex items-center justify-between"
                >
                  <div>
                    <p className="font-semibold text-white">{item.name}</p>
                    <p className="text-xs text-amber-400">₹{item.price}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteMenuItem(item.id)}
                    className="p-2 rounded-lg text-red-400 hover:bg-red-950/50 cursor-pointer"
                    title="Delete Dish"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* All Customer Orders */}
        <div className="p-6 rounded-2xl border border-zinc-800 bg-zinc-900/90">
          <h2 className="text-xl font-bold text-white mb-4">
            All Customer Orders ({orders.length})
          </h2>
          {orders.length === 0 ? (
            <p className="text-sm text-zinc-400">No customer orders found.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-zinc-700 text-amber-300">
                    <th className="py-2 pr-4">Order ID</th>
                    <th className="py-2 pr-4">Customer</th>
                    <th className="py-2 pr-4">Phone</th>
                    <th className="py-2 pr-4">Total</th>
                    <th className="py-2 pr-4">Status</th>
                    <th className="py-2 pr-4">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((ord) => {
                    const oid = ord.order_id ?? ord.id ?? 0;
                    const canCancel = ord.status === "Pending" || ord.status === "Preparing";
                    return (
                      <tr key={oid} className="border-b border-zinc-800">
                        <td className="py-3 pr-4">#{oid}</td>
                        <td className="py-3 pr-4">{ord.customer_name || "-"}</td>
                        <td className="py-3 pr-4">{ord.customer_mobile || "-"}</td>
                        <td className="py-3 pr-4 font-semibold text-amber-400">
                          ₹{Number(ord.total_amount).toFixed(2)}
                        </td>
                        <td className="py-3 pr-4">
                          <select
                            value={ord.status}
                            onChange={(e) => handleOrderStatus(oid, e.target.value)}
                            className="px-2.5 py-1 rounded bg-zinc-950 border border-zinc-700 text-sm"
                          >
                            <option value="Pending">Pending</option>
                            <option value="Preparing">Preparing</option>
                            <option value="Completed">Completed</option>
                            <option value="Received">Received</option>
                            <option value="Cancelled">Cancelled</option>
                          </select>
                          {ord.status === "Cancelled" && ord.cancel_reason && (
                            <p className="text-xs text-red-400 mt-1">
                              Cancelled by {ord.cancelled_by} - {ord.cancel_reason}
                            </p>
                          )}
                        </td>
                        <td className="py-3 pr-4">
                          {canCancel ? (
                            <button
                              type="button"
                              onClick={() => handleCancelOrder(oid)}
                              className="px-3 py-1.5 rounded-lg bg-red-500 hover:bg-red-400 text-white font-semibold text-xs cursor-pointer"
                            >
                              Cancel
                            </button>
                          ) : ord.status === "Cancelled" ? (
                            <span className="text-xs text-zinc-500">Cancelled</span>
                          ) : (
                            <span className="text-xs text-zinc-500">-</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default AdminDashboard;