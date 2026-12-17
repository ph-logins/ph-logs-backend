
const express = require("express");
const router = express.Router();

const upload = require("../middleware/upload");

const {
  getGifts,
  getAdminGifts,
  createGift,
  updateGift,
  deleteGift,
  toggleGiftStatus,
} = require("../controllers/giftController");

// IMPORTANT:
// Replace these imports with the actual middleware
// names and file paths used in your existing backend.
const { protect, adminOnly } = require("../middleware/adminAuthMiddleware");

// Customer routes
router.get("/", getGifts);

// Admin routes
router.get("/admin", protect, adminOnly, getAdminGifts);

router.post(
  "/",
  protect,
  adminOnly,
  upload.single("image"),
  createGift
);

router.put(
  "/:id",
  protect,
  adminOnly,
  upload.single("image"),
  updateGift
);

router.delete(
  "/:id",
  protect,
  adminOnly,
  deleteGift
);

router.patch(
  "/:id/status",
  protect,
  adminOnly,
  toggleGiftStatus
);

module.exports = router;
