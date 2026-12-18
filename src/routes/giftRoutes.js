
// const express = require("express");
// const router = express.Router();

// const upload = require("../middleware/upload");

// const {
//   getGifts,
//   getAdminGifts,
//   createGift,
//   updateGift,
//   deleteGift,
//   toggleGiftStatus,
// } = require("../controllers/giftController");

// // IMPORTANT:
// // Replace these imports with the actual middleware
// // names and file paths used in your existing backend.
// const { protect, adminOnly } = require("../middleware/adminAuthMiddleware");

// // Customer routes
// router.get("/", getGifts);

// // Admin routes
// router.get("/admin", protect, adminOnly, getAdminGifts);

// router.post(
//   "/",
//   protect,
//   adminOnly,
//   upload.single("image"),
//   createGift
// );

// router.put(
//   "/:id",
//   protect,
//   adminOnly,
//   upload.single("image"),
//   updateGift
// );

// router.delete(
//   "/:id",
//   protect,
//   adminOnly,
//   deleteGift
// );

// router.patch(
//   "/:id/status",
//   protect,
//   adminOnly,
//   toggleGiftStatus
// );

// module.exports = router;


const express = require("express");
const router = express.Router();

const upload = require("../middleware/upload");

// Customer authentication
const {
  protect: customerProtect,
} = require("../middleware/authMiddleware");

// Admin authentication
const {
  protect: adminProtect,
  adminOnly,
} = require("../middleware/adminAuthMiddleware");

const {
  getGifts,
  getAdminGifts,
  createGift,
  updateGift,
  deleteGift,
  toggleGiftStatus,
  purchaseGifts,
  getGiftHistory,
  getGiftOrder,
} = require("../controllers/giftController");

// ========================================
// CUSTOMER ROUTES
// ========================================

// Get active gifts
router.get("/", getGifts);

// Purchase gifts using main wallet
router.post("/orders", customerProtect, purchaseGifts);

// Get personal gift history
router.get("/orders", customerProtect, getGiftHistory);

// Get individual gift order
router.get(
  "/orders/:orderId",
  customerProtect,
  getGiftOrder
);

// ========================================
// ADMIN ROUTES
// ========================================

router.get(
  "/admin",
  adminProtect,
  adminOnly,
  getAdminGifts
);

router.post(
  "/",
  adminProtect,
  adminOnly,
  upload.single("image"),
  createGift
);

router.put(
  "/:id",
  adminProtect,
  adminOnly,
  upload.single("image"),
  updateGift
);

router.delete(
  "/:id",
  adminProtect,
  adminOnly,
  deleteGift
);

router.patch(
  "/:id/status",
  adminProtect,
  adminOnly,
  toggleGiftStatus
);

module.exports = router;
