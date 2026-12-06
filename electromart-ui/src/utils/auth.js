// Login session (token aur user) localStorage me rakhte hain
export const isLoggedIn = () => Boolean(localStorage.getItem("token"));

export const getUser = () => {
  try {
    return JSON.parse(localStorage.getItem("user"));
  } catch {
    return null;
  }
};

export const saveSession = ({ token, user }) => {
  localStorage.setItem("token", token);
  localStorage.setItem("user", JSON.stringify(user));
};

export const clearSession = () => {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
};

// "Chandan Sharma" → "CS"
export const getInitials = (name = "") =>
  name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join("");

// Profile (naam, language) browser me save hota hai
export const getProfile = () => {
  try {
    return JSON.parse(localStorage.getItem("profile")) || {};
  } catch {
    return {};
  }
};

export const saveProfile = (data) => {
  localStorage.setItem("profile", JSON.stringify({ ...getProfile(), ...data }));
};

// Order button ke liye: login hai to checkout, nahi to login page
export const goToCheckout = (navigate) => {
  if (isLoggedIn()) {
    navigate("/checkout");
  } else {
    navigate("/login", { state: { from: "/checkout" } });
  }
};
export const isAdmin = () => getUser()?.role === "admin";