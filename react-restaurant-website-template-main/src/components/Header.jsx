import { useState, useEffect } from "react";
import { Menu, X, User, ShieldCheck, LogOut, Package, CheckCircle2, Heart } from "lucide-react";
import { useNavigate, useLocation } from "react-router-dom";
import axios from "axios";
import Logo from "../assets/images/logo.png";
import { useAuth } from "../context/AuthContext";

const API_BASE = "http://localhost:5000";
const ORDERS_STORAGE_KEY = "chamisse_orders";

const NAV_ITEMS = [
  { name: "Home", href: "#hero" },
  { name: "About", href: "#about" },
  { name: "Menu", href: "#menu" },
  { name: "Chefs", href: "#chefs" },
  { name: "Contact", href: "#contact" },
];

const Header = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [hasScrolled, setHasScrolled] = useState(false);
  const [wishlistCount, setWishlistCount] = useState(0);

  const {
    user,
    loginUser,
    directLogin,
    registerUser,
    logoutUser,
    authModal,
    openLogin,
    openSignIn,
    closeAuthModal,
  } = useAuth();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [mobile, setMobile] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("user");
  const [authMsg, setAuthMsg] = useState("");
  const [authSuccess, setAuthSuccess] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [profileOpen, setProfileOpen] = useState(false);
  const [userOrders, setUserOrders] = useState([]);
  const [loadingProfileOrders, setLoadingProfileOrders] = useState(false);

  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const handleScroll = () => setHasScrolled(window.scrollY > 50);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // CHANGE 1: Wishlist Count - Login illana Guest la irunthu, Login iruntha DB la irunthu
  const fetchWishlistCount = async () => {
    // Login illana - Guest Wishlist Count
    if (!user?.id) {
      try {
        const guest = JSON.parse(localStorage.getItem("guest_wishlist") || "[]");
        setWishlistCount(Array.isArray(guest) ? guest.length : 0);
      } catch { setWishlistCount(0); }
      return;
    }
    try {
      const res = await axios.get(`${API_BASE}/api/wishlist/${user.id}`);
      setWishlistCount(Array.isArray(res.data) ? res.data.length : 0);
    } catch {
      setWishlistCount(0);
    }
  };

  useEffect(() => {
    fetchWishlistCount();
    const handleUpdate = () => fetchWishlistCount();
    window.addEventListener("wishlist-updated", handleUpdate);
    // Guest Wishlist ah vera Tab la maathinalum update aagum
    window.addEventListener("storage", handleUpdate);
    return () => {
      window.removeEventListener("wishlist-updated", handleUpdate);
      window.removeEventListener("storage", handleUpdate);
    };
  }, [user]);

  // CHANGE 2: Header Heart Click panna - Wishlist ah kaatu nu Flag vachu anuppu
  const handleWishlistClick = () => {
    setIsMenuOpen(false);
    // CafeWorkspace ku - Wishlist ah kaatu nu sollu
    localStorage.setItem("show_wishlist", "true");
    const goToMenu = () => {
      const target = document.querySelector("#menu");
      if (target) target.scrollIntoView({ behavior: "smooth" });
      setTimeout(() => window.dispatchEvent(new Event("open-wishlist")), 400);
    };
    if (location.pathname !== "/") {
      navigate("/");
      setTimeout(goToMenu, 300);
    } else {
      goToMenu();
    }
  };

  const getLocalOrdersForUser = (activeUser) => {
    try {
      const raw = localStorage.getItem(ORDERS_STORAGE_KEY);
      const allLocalOrders = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(allLocalOrders) || !activeUser) return [];
      const activeEmail = (activeUser.email || "").trim().toLowerCase();
      return allLocalOrders.filter((ord) => {
        const orderEmail = (ord.customer_email || ord.email || "").trim().toLowerCase();
        const sameId = activeUser.id && ord.user_id && String(ord.user_id) === String(activeUser.id);
        const sameEmail = activeEmail && orderEmail && activeEmail === orderEmail;
        return sameId || sameEmail;
      });
    } catch { return []; }
  };

  const fetchUserOrders = async (activeUser) => {
    if (!activeUser) return;
    setLoadingProfileOrders(true);
    const localOrders = getLocalOrdersForUser(activeUser);
    try {
      if (activeUser.id) {
        const res = await axios.get(`${API_BASE}/api/orders/user/${activeUser.id}`);
        const apiOrders = Array.isArray(res.data) ? res.data : [];
        setUserOrders(apiOrders.length > 0 ? apiOrders : localOrders);
      } else { setUserOrders(localOrders); }
    } catch { setUserOrders(localOrders); } finally { setLoadingProfileOrders(false); }
  };

  const handleOpenProfile = () => {
    setIsMenuOpen(false);
    setProfileOpen(true);
    fetchUserOrders(user);
  };

  const handleNavigation = (href) => {
    setIsMenuOpen(false);
    if (location.pathname !== "/") {
      navigate("/");
      setTimeout(() => { const target = document.querySelector(href); if (target) target.scrollIntoView({ behavior: "smooth" }); }, 150);
      return;
    }
    const target = document.querySelector(href);
    if (target) target.scrollIntoView({ behavior: "smooth" });
  };

  const resetForm = (keepEmail = false) => {
    setName("");
    if (!keepEmail) setEmail("");
    setMobile("");
    setPassword("");
    setRole("user");
    setAuthMsg("");
    setAuthSuccess(false);
  };

  const handleOpenMode = (mode) => {
    resetForm(false);
    setIsMenuOpen(false);
    if (mode === "register") openSignIn();
    else openLogin();
  };

  const finishLoginRedirect = (loggedUser) => {
    if (directLogin) directLogin(loggedUser);
    closeAuthModal();
    resetForm(false);
    if (loggedUser.role === "admin") navigate("/admin");
    else navigate("/");
  };

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthMsg("");
    setAuthSuccess(false);
    setSubmitting(true);
    try {
      if (authModal.mode === "register") {
        let registeredUser = null;
        try {
          const res = await axios.post(`${API_BASE}/api/register`, { name, email, mobile, password, role });
          registeredUser = res.data?.user || { name, email, mobile, role };
          if (registerUser) registerUser({ name, email, mobile, password, role });
        } catch (apiErr) {
          if (registerUser) {
            const localRes = registerUser({ name, email, mobile, password, role });
            if (!localRes.success) throw new Error(localRes.message || apiErr?.response?.data?.message || "Registration failed.");
            registeredUser = localRes.user;
          } else throw apiErr;
        }
        const savedEmail = email;
        setName("");
        setMobile("");
        setPassword("");
        setRole("user");
        setEmail(savedEmail);
        setAuthMsg("Account created successfully! Please login.");
        setAuthSuccess(true);
        setSubmitting(false);
        openLogin();
        setTimeout(() => {
          setAuthMsg("Account created successfully! Please login.");
          setAuthSuccess(true);
          setEmail(savedEmail);
        }, 50);
        return;
      } else {
        let loggedUser = null;
        try {
          const res = await axios.post(`${API_BASE}/login/request`, { email, password });
          loggedUser = {
            ...(res.data?.user || {}),
            email: res.data?.user?.email || email.trim().toLowerCase(),
            role: res.data?.user?.role || (email.trim().toLowerCase() === "admin@gmail.com" ? "admin" : "user"),
          };
        } catch (apiErr) {
          if (loginUser) {
            const localLogin = loginUser({ email, password });
            if (localLogin?.success && localLogin?.user) loggedUser = localLogin.user;
            else throw new Error(localLogin?.message || apiErr?.response?.data?.message || "Invalid email or password.");
          } else throw apiErr;
        }
        finishLoginRedirect(loggedUser);
      }
    } catch (err) {
      setAuthSuccess(false);
      setAuthMsg(err?.message || err?.response?.data?.message || "Authentication failed. Check server.");
    } finally { setSubmitting(false); }
  };

  const renderOrderItems = (rawItems) => {
    try {
      const parsed = typeof rawItems === "string" ? JSON.parse(rawItems) : rawItems;
      if (Array.isArray(parsed)) return parsed.map((i) => `${i.name} × ${i.qty || 1}`).join(", ");
      return String(rawItems);
    } catch { return String(rawItems); }
  };

  const receivedOrders = userOrders.filter((o) => String(o.status).toLowerCase() === "completed" || String(o.status).toLowerCase() === "received");

  return (
    <>
      <header className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${hasScrolled || location.pathname !== "/" ? "bg-background/95 backdrop-blur-md shadow-lg border-b border-border/40" : "bg-transparent"}`}>
        <nav className="container-width">
          <div className="flex items-center justify-between h-16 md:h-20">
            <div onClick={() => navigate("/")} className="flex-shrink-0 cursor-pointer">
              <img src={Logo} alt="Chamisse Cafe Logo" width={180} height={180} className="p-2" />
            </div>
            <div className="hidden md:flex items-center space-x-6">
              {NAV_ITEMS.map(({ name: itemName, href }) => (
                <button key={itemName} type="button" onClick={() => handleNavigation(href)} className="text-foreground hover:text-primary px-2 py-2 text-sm font-medium transition-colors duration-200 relative group cursor-pointer">
                  {itemName}
                  <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-primary transition-all duration-300 group-hover:w-full" />
                </button>
              ))}
              <div className="h-5 w-px bg-border" />
              {/* Wishlist Heart - TOP LA */}
              <button
                type="button"
                onClick={handleWishlistClick}
                className="relative p-2 rounded-full hover:bg-zinc-800 transition cursor-pointer"
                title="My Wishlist"
              >
                <Heart className={`w-5 h-5 ${wishlistCount > 0 ? "text-red-500 fill-red-500" : "text-white"}`} />
                {wishlistCount > 0 && (
                  <span className="absolute -top-1 -right-1 bg-amber-500 text-black text-[10px] font-bold min-w-[18px] h-[18px] flex items-center justify-center rounded-full px-1">
                    {wishlistCount}
                  </span>
                )}
              </button>
              {user ? (
                <div className="flex items-center gap-3">
                  {user.role === "admin" && (
                    <button type="button" onClick={() => navigate("/admin")} className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-amber-500/20 border border-amber-500/40 text-amber-300 hover:bg-amber-500/30 text-sm font-medium cursor-pointer">
                      <ShieldCheck className="w-4 h-4" /> Admin
                    </button>
                  )}
                  <button type="button" onClick={handleOpenProfile} className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-zinc-900 border border-amber-500/40 text-amber-300 hover:bg-zinc-800 text-sm font-medium transition cursor-pointer" title="View Profile & Orders">
                    <User className="w-4 h-4" /> {user.name}
                  </button>
                  <button type="button" onClick={() => { setProfileOpen(false); logoutUser(); navigate("/"); }} className="flex items-center gap-1 px-3 py-1.5 rounded-md border border-border hover:bg-muted text-sm text-foreground cursor-pointer">
                    <LogOut className="w-3.5 h-3.5" /> Logout
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-3">
                  <button type="button" onClick={() => handleOpenMode("login")} className="px-4 py-1.5 rounded-md border border-primary/60 text-foreground hover:bg-primary/10 text-sm font-medium transition cursor-pointer">Login</button>
                  <button type="button" onClick={() => handleOpenMode("register")} className="px-4 py-1.5 rounded-md bg-primary hover:bg-primary/90 text-primary-foreground text-sm font-semibold transition cursor-pointer">Sign In</button>
                </div>
              )}
            </div>
            <div className="md:hidden flex items-center gap-2">
              {/* Mobile la yum Heart */}
              <button type="button" onClick={handleWishlistClick} className="relative p-2 rounded-full hover:bg-zinc-800 cursor-pointer" title="My Wishlist">
                <Heart className={`w-5 h-5 ${wishlistCount > 0 ? "text-red-500 fill-red-500" : "text-white"}`} />
                {wishlistCount > 0 && (
                  <span className="absolute -top-1 -right-1 bg-amber-500 text-black text-[10px] font-bold min-w-[18px] h-[18px] flex items-center justify-center rounded-full px-1">
                    {wishlistCount}
                  </span>
                )}
              </button>
              <button type="button" onClick={() => setIsMenuOpen(!isMenuOpen)} className="text-foreground hover:text-primary focus:outline-none cursor-pointer" aria-label="Toggle navigation menu">
                {isMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
              </button>
            </div>
          </div>
          {isMenuOpen && (
            <div className="md:hidden px-3 pt-2 pb-4 space-y-2 bg-background/95 backdrop-blur-md rounded-lg mt-2 border border-border">
              {NAV_ITEMS.map(({ name: itemName, href }) => (
                <button key={itemName} type="button" onClick={() => handleNavigation(href)} className="text-foreground hover:text-primary block px-3 py-2 text-base font-medium w-full text-left cursor-pointer">{itemName}</button>
              ))}
              <div className="pt-2 border-t border-border flex flex-col gap-2">
                {user ? (
                  <>
                    <button type="button" onClick={handleOpenProfile} className="w-full py-2 rounded bg-zinc-900 border border-amber-500/40 text-amber-300 font-medium text-sm cursor-pointer">Profile ({user.name})</button>
                    {user.role === "admin" && (
                      <button type="button" onClick={() => { setIsMenuOpen(false); navigate("/admin"); }} className="w-full py-2 rounded bg-amber-500/20 text-amber-300 font-medium text-sm cursor-pointer">Admin Dashboard</button>
                    )}
                    <button type="button" onClick={() => { logoutUser(); setIsMenuOpen(false); navigate("/"); }} className="w-full py-2 rounded border border-border text-sm cursor-pointer">Logout</button>
                  </>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    <button type="button" onClick={() => handleOpenMode("login")} className="py-2 rounded border border-primary/60 text-sm font-medium cursor-pointer">Login</button>
                    <button type="button" onClick={() => handleOpenMode("register")} className="py-2 rounded bg-primary text-primary-foreground text-sm font-semibold cursor-pointer">Sign In</button>
                  </div>
                )}
              </div>
            </div>
          )}
        </nav>
      </header>

      {authModal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="relative w-full max-w-md rounded-2xl border border-amber-500/30 bg-zinc-950 p-6 md:p-8 shadow-2xl text-white">
            <button type="button" onClick={() => { setAuthMsg(""); setAuthSuccess(false); closeAuthModal(); }} className="absolute top-4 right-4 text-zinc-400 hover:text-white cursor-pointer"><X className="w-5 h-5" /></button>
            <h2 className="text-2xl font-playfair font-bold text-amber-400 mb-1">{authModal.mode === "register" ? "Create Account" : "Welcome Back"}</h2>
            <p className="text-sm text-zinc-400 mb-5">{authModal.mode === "register" ? "Fill your details to create an account at Chamisse Cafe" : "Login with your email and password"}</p>
            {authMsg && (
              <div className={`mb-4 text-sm rounded-lg px-3.5 py-2.5 border ${authSuccess ? "text-emerald-300 bg-emerald-950/50 border-emerald-700/60" : "text-red-300 bg-red-950/40 border-red-800/50"}`}>{authMsg}</div>
            )}
            <form onSubmit={handleAuthSubmit} className="space-y-4">
              {authModal.mode === "register" && (
                <>
                  <div>
                    <label className="block text-xs text-zinc-400 mb-1">Full Name</label>
                    <input type="text" placeholder="Enter your name" value={name} onChange={(e) => setName(e.target.value)} required className="w-full px-3.5 py-2.5 rounded-lg bg-zinc-900 border border-zinc-700 focus:border-amber-400 outline-none text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs text-zinc-400 mb-1">Phone Number</label>
                    <input type="tel" placeholder="Enter phone number" value={mobile} onChange={(e) => setMobile(e.target.value)} required className="w-full px-3.5 py-2.5 rounded-lg bg-zinc-900 border border-zinc-700 focus:border-amber-400 outline-none text-sm" />
                  </div>
                </>
              )}
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Email Address</label>
                <input type="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} required className="w-full px-3.5 py-2.5 rounded-lg bg-zinc-900 border border-zinc-700 focus:border-amber-400 outline-none text-sm" />
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Password</label>
                <input type="password" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} required className="w-full px-3.5 py-2.5 rounded-lg bg-zinc-900 border border-zinc-700 focus:border-amber-400 outline-none text-sm" />
              </div>
              {authModal.mode === "register" && (
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">Account Type</label>
                  <select value={role} onChange={(e) => setRole(e.target.value)} className="w-full px-3.5 py-2.5 rounded-lg bg-zinc-900 border border-zinc-700 focus:border-amber-400 outline-none text-sm">
                    <option value="user">Customer</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
              )}
              <button type="submit" disabled={submitting} className="w-full py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-bold text-sm transition cursor-pointer">
                {submitting ? "Please wait..." : authModal.mode === "register" ? "Sign In / Register" : "Login"}
              </button>
            </form>
            <div className="mt-5 text-center text-sm text-zinc-400">
              {authModal.mode === "register" ? (
                <>Already have an account? <button type="button" onClick={() => handleOpenMode("login")} className="text-amber-400 underline cursor-pointer">Login</button></>
              ) : (
                <>Don&apos;t have an account? <button type="button" onClick={() => handleOpenMode("register")} className="text-amber-400 underline cursor-pointer">Sign In</button></>
              )}
            </div>
          </div>
        </div>
      )}

      {profileOpen && user && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="relative w-full max-w-2xl rounded-2xl border border-amber-500/30 bg-zinc-950 p-6 md:p-8 shadow-2xl text-white my-8">
            <button type="button" onClick={() => setProfileOpen(false)} className="absolute top-4 right-4 text-zinc-400 hover:text-white cursor-pointer"><X className="w-5 h-5" /></button>
            <h2 className="text-2xl font-playfair font-bold text-amber-400 mb-4">My Profile</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-xl bg-zinc-900 border border-zinc-800 mb-6 text-sm">
              <div><span className="text-zinc-400 block text-xs">Full Name</span><span className="font-semibold text-white">{user.name || "-"}</span></div>
              <div><span className="text-zinc-400 block text-xs">Email</span><span className="font-semibold text-white">{user.email || "-"}</span></div>
              <div><span className="text-zinc-400 block text-xs">Phone / Mobile</span><span className="font-semibold text-white">{user.mobile || "-"}</span></div>
              <div><span className="text-zinc-400 block text-xs">Account Role</span><span className="font-semibold text-amber-300 uppercase">{user.role || "user"}</span></div>
            </div>
            <div className="grid grid-cols-2 gap-3 mb-6">
              <div className="p-3.5 rounded-xl bg-zinc-900 border border-zinc-800 flex items-center gap-3"><Package className="w-5 h-5 text-amber-400" /><div><div className="text-lg font-bold text-white">{userOrders.length}</div><div className="text-xs text-zinc-400">Total Ordered</div></div></div>
              <div className="p-3.5 rounded-xl bg-zinc-900 border border-zinc-800 flex items-center gap-3"><CheckCircle2 className="w-5 h-5 text-emerald-400" /><div><div className="text-lg font-bold text-emerald-300">{receivedOrders.length}</div><div className="text-xs text-zinc-400">Received / Completed</div></div></div>
            </div>
            <h3 className="text-lg font-bold text-amber-400 mb-3">Ordered & Received Details</h3>
            {loadingProfileOrders ? <p className="text-sm text-zinc-400">Loading your orders...</p> : userOrders.length === 0 ? <p className="text-sm text-zinc-400">No orders placed yet.</p> : (
              <div className="max-h-72 overflow-y-auto space-y-3 pr-1">
                {userOrders.map((ord) => {
                  const oid = ord.order_id ?? ord.id ?? 0;
                  const isReceived = String(ord.status).toLowerCase() === "completed" || String(ord.status).toLowerCase() === "received";
                  return (
                    <div key={oid} className="p-4 rounded-xl bg-zinc-900 border border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm">
                      <div>
                        <div className="font-semibold text-white">Order #{oid} <span className="text-amber-400 font-bold ml-2">₹{Number(ord.total_amount).toFixed(2)}</span></div>
                        <div className="text-xs text-zinc-400 mt-1">Items: {renderOrderItems(ord.items)}</div>
                        {ord.created_at && <div className="text-[11px] text-zinc-500 mt-0.5">{new Date(ord.created_at).toLocaleString()}</div>}
                      </div>
                      <div><span className={`px-3 py-1 rounded-full text-xs font-semibold ${isReceived ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40" : "bg-amber-500/20 text-amber-300 border border-amber-500/40"}`}>{isReceived ? `${ord.status} (Received)` : ord.status}</span></div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
};

export default Header;