import User from "../models/user.js";

const requireAdmin = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user || user.role !== "admin") {
      return res.status(403).json({ message: "Admin access only" });
    }
    next();
  } catch {
    res.status(500).json({ message: "Failed to verify admin access" });
  }
};

export default requireAdmin;