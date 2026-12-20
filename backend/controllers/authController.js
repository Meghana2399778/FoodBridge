
import User from "../models/User.js";
import Organization from "../models/Organization.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { setTokenCookie } from "../utils/token.js";
import { ngoApprovalFilter, organizationStatus } from "../middleware/ngoApprovalMiddleware.js";

async function approvalFor(user) {
  if (!user || user.role !== "ngo") return undefined;
  const org = await Organization.findOne(ngoApprovalFilter(user._id));
  return organizationStatus(org);
}

const publicUser = (user, approvalStatus) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  phone: user.phone,
  role: user.role,
  ...(user.role === "ngo" ? { approvalStatus: approvalStatus || "none" } : {})
});

function parseRegistrationCoordinates(value) {
  if (!Array.isArray(value) || value.length !== 2) return [0, 0];
  const [lng, lat] = value.map(Number);
  if (!Number.isFinite(lng) || !Number.isFinite(lat) || Math.abs(lng) > 180 || Math.abs(lat) > 90) return [0, 0];
  return [lng, lat];
}

export const register = asyncHandler(async (req, res) => {
  const { name, email, password, phone, role } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ message: "Name, email and password are required" });
  }

  if (password.length < 8) {
    return res.status(400).json({ message: "Password must contain at least 8 characters" });
  }

  if (role && !["donor", "ngo", "organisation"].includes(role)) {
    return res.status(400).json({ message: "Invalid role" });
  }

  const normalizedRole = role || "donor";
  const exists = await User.findOne({ email: String(email).toLowerCase().trim() });

  if (exists) {
    return res.status(409).json({ message: "Email already registered" });
  }

  const user = await User.create({
    name,
    email,
    password,
    phone: phone || "",
    role: normalizedRole
  });

  if (normalizedRole === "ngo") {
    try {
      await Organization.create({
        user: user._id,
        type: "ngo",
        name: String(req.body.organizationName || name).trim(),
        registrationNumber: String(req.body.registrationNumber || "").trim(),
        description: String(req.body.organizationDescription || "").trim(),
        address: String(req.body.organizationAddress || "Address pending").trim(),
        location: {
          type: "Point",
          coordinates: parseRegistrationCoordinates(req.body.coordinates)
        },
        approvalStatus: "pending",
        verified: false,
        rejectionReason: "",
        reviewedAt: null
      });
    } catch (err) {
      await User.deleteOne({ _id: user._id });
      throw err;
    }
  }

  setTokenCookie(res, user._id);
  res.status(201).json({
    user: publicUser(user, await approvalFor(user))
  });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({
    email: String(email || "").toLowerCase().trim()
  }).select("+password");

  if (!user || !(await user.comparePassword(password || ""))) {
    return res.status(401).json({ message: "Invalid email or password" });
  }

  if (!user.isActive) {
    return res.status(403).json({ message: "Account is disabled" });
  }

  setTokenCookie(res, user._id);

  res.json({
    user: publicUser(user, await approvalFor(user))
  });
});

export const logout = (_req, res) => {
  const isProduction = process.env.NODE_ENV === "production";

  res.clearCookie("token", {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? "none" : "lax",
    path: "/"
  });

  res.json({ message: "Logged out" });
};

export const me = asyncHandler(async (req, res) => {
  res.json({
    user: publicUser(req.user, await approvalFor(req.user))
  });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const allowed = ["name", "phone"];

  allowed.forEach(k => {
    if (req.body[k] !== undefined) {
      req.user[k] = String(req.body[k]).trim();
    }
  });

  if (!req.user.name) {
    return res.status(400).json({ message: "Name is required" });
  }

  await req.user.save();

  res.json({
    user: publicUser(req.user, await approvalFor(req.user))
  });
});

