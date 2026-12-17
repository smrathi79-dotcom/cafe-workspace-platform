import { createContext, useContext, useState } from "react";

const AuthContext = createContext(null);

const USERS_KEY = "chamisse_users";
const CURRENT_USER_KEY = "cafe_user";
const ADMIN_REDIRECT_PATH = "/admin";
const USER_REDIRECT_PATH = "/";

const normalizeRole = (rawRole) => {
  const value = (rawRole || "user").toString().trim().toLowerCase();
  if (value === "admin") return "admin";
  if (value === "customer" || value === "user") return "user";
  return "user";
};

const seedDefaultAdmin = () => {
  const saved = localStorage.getItem(USERS_KEY);
  const users = saved ? JSON.parse(saved) : [];
  const hasAdmin = users.some((u) => u.role === "admin");
  if (!hasAdmin) {
    const defaultAdmin = {
      id: 1,
      name: "Admin",
      email: "admin@gmail.com",
      mobile: "9876543210",
      phone: "9876543210",
      password: "admin123",
      role: "admin",
    };
    users.push(defaultAdmin);
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
  }
};

export const AuthProvider = ({ children, onAuthRedirect }) => {
  const [user, setUser] = useState(() => {
    seedDefaultAdmin();
    const saved = localStorage.getItem(CURRENT_USER_KEY);
    return saved ? JSON.parse(saved) : null;
  });

  const [authModal, setAuthModal] = useState({ open: false, mode: "login" });
  const [authNotice, setAuthNotice] = useState("");

  const getUsers = () => {
    seedDefaultAdmin();
    const saved = localStorage.getItem(USERS_KEY);
    return saved ? JSON.parse(saved) : [];
  };

  const navigateToPath = (targetPath, loggedInUser) => {
    if (!targetPath) return;
    if (typeof onAuthRedirect === "function") {
      onAuthRedirect(targetPath, loggedInUser);
    } else if (window.location.pathname !== targetPath) {
      window.location.assign(targetPath);
    }
  };

  const completeLogin = (loggedInUser) => {
    const cleanRole = normalizeRole(loggedInUser.role);
    const finalUser = { ...loggedInUser, role: cleanRole };
    const successMsg = `Login successful! Welcome, ${finalUser.name}.`;
    localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(finalUser));
    setUser(finalUser);
    setAuthNotice(successMsg);
    setAuthModal({ open: false, mode: "login" });
    const targetPath = cleanRole === "admin" ? ADMIN_REDIRECT_PATH : USER_REDIRECT_PATH;
    navigateToPath(targetPath, finalUser);
    return { success: true, message: successMsg, user: finalUser, redirectTo: targetPath };
  };

  // FIX: Backend / Header la irunthu vantha user-a password illama direct login pannu
  const directLogin = (loggedInUser) => {
    if (!loggedInUser?.email) return { success: false, message: "No user data" };
    return completeLogin(loggedInUser);
  };

  const registerUser = (formData) => {
    const users = getUsers();
    const name = (formData?.name || formData?.fullname || "").trim();
    const cleanEmail = (formData?.email || "").trim().toLowerCase();
    const mobile = (formData?.mobile ?? formData?.phone ?? "").toString().trim();
    const password = formData?.password || "";
    const role = normalizeRole(formData?.role);
    if (!name || !cleanEmail || !mobile || !password) {
      return { success: false, message: "Please fill Name, Email, Mobile, and Password." };
    }
    const alreadyExists = users.some((u) => (u.email || "").toLowerCase() === cleanEmail);
    if (alreadyExists) {
      return { success: false, message: "An account with this email already exists." };
    }
    const newUser = { id: Date.now(), name, email: cleanEmail, mobile, phone: mobile, password, role };
    localStorage.setItem(USERS_KEY, JSON.stringify([...users, newUser]));
    return { success: true, message: "Account created successfully! Please login.", user: newUser };
  };

  const loginUser = (credentials, passwordArg) => {
    let cleanEmail = "";
    let password = "";
    let selectedRole = "";
    if (typeof credentials === "string") {
      cleanEmail = credentials.trim().toLowerCase();
      password = passwordArg || "";
    } else if (typeof credentials === "object" && credentials !== null) {
      cleanEmail = (credentials.email || credentials.loginid || credentials.loginId || credentials.mobile || credentials.phone || "").trim().toLowerCase();
      password = credentials.password || credentials.loginPassword || "";
      selectedRole = credentials.role ? normalizeRole(credentials.role) : "";
    }
    const users = getUsers();
    const matchedUser = users.find(
      (u) =>
        ((u.email || "").toLowerCase() === cleanEmail ||
          (u.mobile || "").toString() === cleanEmail ||
          (u.phone || "").toString() === cleanEmail) &&
        u.password === password
    );
    if (!matchedUser) {
      return { success: false, message: "Invalid email or password. Please create an account first." };
    }
    if (selectedRole === "admin" && matchedUser.role !== "admin") {
      return { success: false, message: "This account is not an Admin account." };
    }
    if (selectedRole === "user" && matchedUser.role === "admin") {
      return { success: false, message: "Admin account cannot login as Customer. Please select Admin." };
    }
    const finalRole = normalizeRole(matchedUser.role);
    const loggedInUser = { id: matchedUser.id, name: matchedUser.name, email: matchedUser.email, mobile: matchedUser.mobile ?? matchedUser.phone ?? "", phone: matchedUser.mobile ?? matchedUser.phone ?? "", role: finalRole };
    return completeLogin(loggedInUser);
  };

  const resetPassword = (email, newPassword) => {
    const cleanEmail = (email || "").trim().toLowerCase();
    const users = getUsers();
    const userIndex = users.findIndex((u) => (u.email || "").toLowerCase() === cleanEmail);
    if (userIndex === -1) return { success: false, message: "No account found with this email address." };
    users[userIndex] = { ...users[userIndex], password: newPassword };
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
    return { success: true, message: "Password updated successfully! Please login." };
  };

  const logoutUser = () => {
    localStorage.removeItem(CURRENT_USER_KEY);
    setUser(null);
    setAuthNotice("");
  };

  const clearAuthNotice = () => setAuthNotice("");
  const openLogin = () => setAuthModal({ open: true, mode: "login" });
  const openSignIn = () => setAuthModal({ open: true, mode: "register" });
  const openForgot = () => setAuthModal({ open: true, mode: "forgot" });
  const closeAuthModal = () => setAuthModal((prev) => ({ ...prev, open: false }));

  return (
    <AuthContext.Provider
      value={{
        user,
        loginUser,
        directLogin,
        registerUser,
        resetPassword,
        logoutUser,
        authModal,
        authNotice,
        clearAuthNotice,
        openLogin,
        openSignIn,
        openForgot,
        closeAuthModal,
        adminRedirectPath: ADMIN_REDIRECT_PATH,
        userRedirectPath: USER_REDIRECT_PATH,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);