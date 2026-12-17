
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
const { protect, adminOnly } = require("../middleware/authMiddleware");

// Customer routes
router.get("/", getGifts);

// Admin routes
router.get("/admin", protect, admin, getAdminGifts);

router.post(
  "/",
  protect,
  admin,
  upload.single("image"),
  createGift
);

router.put(
  "/:id",
  protect,
  admin,
  upload.single("image"),
  updateGift
);

router.delete(
  "/:id",
  protect,
  admin,
  deleteGift
);

router.patch(
  "/:id/status",
  protect,
  admin,
  toggleGiftStatus
);

module.exports = router;
