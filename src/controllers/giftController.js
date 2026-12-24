const mongoose = require("mongoose");
const crypto = require("crypto");
const User = require("../models/User");
const GiftOrder = require("../models/GiftOrder");
const Gift = require("../models/Gift");
const sendEmail = require("../utils/sendEmail");
const cloudinary = require("../config/cloudinary");

// Upload image to Cloudinary
const uploadToCloudinary = (fileBuffer) => {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: "numio/gifts",
        resource_type: "image",
      },
      (error, result) => {
        if (error) {
          return reject(error);
        }

        resolve(result);
      }
    );

    stream.end(fileBuffer);
  });
};

// Delete image from Cloudinary
const deleteCloudinaryImage = async (publicId) => {
  if (!publicId) return;

  try {
    await cloudinary.uploader.destroy(publicId);
  } catch (error) {
    console.error("Cloudinary image deletion failed:", error);
  }
};

// GET ALL ACTIVE GIFTS (CUSTOMER)
exports.getGifts = async (req, res) => {
  try {
    const gifts = await Gift.find({
      isActive: true,
    }).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: gifts.length,
      gifts,
    });
  } catch (error) {
    console.error("Get gifts error:", error);

    res.status(500).json({
      message: "Failed to retrieve gifts.",
    });
  }
};

// GET ALL GIFTS (ADMIN)
exports.getAdminGifts = async (req, res) => {
  try {
    const gifts = await Gift.find().sort({
      createdAt: -1,
    });

    res.status(200).json({
      success: true,
      count: gifts.length,
      gifts,
    });
  } catch (error) {
    console.error("Admin gifts error:", error);

    res.status(500).json({
      message: "Failed to load gift products.",
    });
  }
};

// CREATE GIFT
exports.createGift = async (req, res) => {
  try {
    const { name, category, price } = req.body;

    if (!name || !category || !price) {
      return res.status(400).json({
        message: "Name, category and price are required.",
      });
    }

    if (!Number.isFinite(Number(price)) || Number(price) <= 0) {
      return res.status(400).json({
        message: "Please enter a valid price.",
      });
    }

    if (!req.file) {
      return res.status(400).json({
        message: "Gift image is required.",
      });
    }

    const uploadedImage = await uploadToCloudinary(
      req.file.buffer
    );

    const gift = await Gift.create({
      name: name.trim(),
      category,
      price: Number(price),
      image: uploadedImage.secure_url,
      imagePublicId: uploadedImage.public_id,
      isActive: true,
    });

    res.status(201).json({
      success: true,
      message: "Gift uploaded successfully.",
      gift,
    });
  } catch (error) {
    console.error("Create gift error:", error);

    res.status(500).json({
      message: "Failed to upload gift.",
    });
  }
};

// UPDATE GIFT
exports.updateGift = async (req, res) => {
  try {
    const { name, category, price } = req.body;

    const gift = await Gift.findById(req.params.id);

    if (!gift) {
      return res.status(404).json({
        message: "Gift product not found.",
      });
    }

    if (name !== undefined) {
      if (!name.trim()) {
        return res.status(400).json({
          message: "Gift name cannot be empty.",
        });
      }

      gift.name = name.trim();
    }

    if (category !== undefined) {
      gift.category = category;
    }

    if (price !== undefined) {
      if (!Number.isFinite(Number(price)) || Number(price) <= 0) {
        return res.status(400).json({
          message: "Please enter a valid price.",
        });
      }

      gift.price = Number(price);
    }

    // Replace image if a new one is uploaded
    if (req.file) {
      const uploadedImage = await uploadToCloudinary(
        req.file.buffer
      );

      const oldImagePublicId = gift.imagePublicId;

      gift.image = uploadedImage.secure_url;
      gift.imagePublicId = uploadedImage.public_id;

      await deleteCloudinaryImage(oldImagePublicId);
    }

    await gift.save();

    res.status(200).json({
      success: true,
      message: "Gift updated successfully.",
      gift,
    });
  } catch (error) {
    console.error("Update gift error:", error);

    res.status(500).json({
      message: "Failed to update gift.",
    });
  }
};

// DELETE GIFT
exports.deleteGift = async (req, res) => {
  try {
    const gift = await Gift.findById(req.params.id);

    if (!gift) {
      return res.status(404).json({
        message: "Gift product not found.",
      });
    }

    await deleteCloudinaryImage(gift.imagePublicId);

    await gift.deleteOne();

    res.status(200).json({
      success: true,
      message: "Gift deleted successfully.",
    });
  } catch (error) {
    console.error("Delete gift error:", error);

    res.status(500).json({
      message: "Failed to delete gift.",
    });
  }
};

// ACTIVATE / DEACTIVATE GIFT
exports.toggleGiftStatus = async (req, res) => {
  try {
    const gift = await Gift.findById(req.params.id);

    if (!gift) {
      return res.status(404).json({
        message: "Gift product not found.",
      });
    }

    gift.isActive = !gift.isActive;

    await gift.save();

    res.status(200).json({
      success: true,
      message: `Gift ${
        gift.isActive ? "activated" : "deactivated"
      } successfully.`,
      gift,
    });
  } catch (error) {
    console.error("Toggle gift error:", error);

    res.status(500).json({
      message: "Failed to update gift status.",
    });
  }
};



const escapeHtml = (value = "") =>
    String(value).replace(/[&<>"']/g, (char) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
    }[char]));

const formatGiftPrice = (amount) =>
    new Intl.NumberFormat("en-NG", {
        style: "currency",
        currency: "NGN",
        maximumFractionDigits: 2,
    }).format(Number(amount || 0));


const sendGiftOrderNotification = async (order) => {
    try {
        console.log("========== GIFT EMAIL DEBUG ==========");

        console.log("Order ID:", order.orderId);
        console.log("Resend API Key exists:", !!process.env.RESEND_API_KEY);
        console.log("EMAIL_FROM:", process.env.EMAIL_FROM);
        console.log(
            "NOTIFICATION_EMAIL:",
            process.env.NOTIFICATION_EMAIL
        );

        if (!process.env.RESEND_API_KEY) {
            throw new Error("RESEND_API_KEY is missing.");
        }

        if (!process.env.EMAIL_FROM) {
            throw new Error("EMAIL_FROM is missing.");
        }

        if (!process.env.NOTIFICATION_EMAIL) {
            throw new Error("NOTIFICATION_EMAIL is missing.");
        }

        const itemsHtml = order.items.map((item) => `
            <tr>
                <td>${escapeHtml(item.name)}</td>
                <td>${item.quantity}</td>
                <td>${formatGiftPrice(item.price)}</td>
                <td>${formatGiftPrice(item.lineTotal)}</td>
            </tr>
        `).join("");

        const html = `
            <div style="font-family:Arial,sans-serif;max-width:700px;margin:auto;">
                <h2 style="background:#0052ff;color:white;padding:20px;">
                    PH Logs - New Gift Order
                </h2>

                <h3>Order Information</h3>
                <p><strong>Order ID:</strong> ${escapeHtml(order.orderId)}</p>
                <p><strong>Payment:</strong> Successful</p>
                <p><strong>Payment Method:</strong> Main Wallet</p>
                <p><strong>Delivery Status:</strong> ${escapeHtml(order.deliveryStatus)}</p>

                <h3>Purchased Gifts</h3>

                <table style="width:100%;border-collapse:collapse;" cellpadding="10" border="1">
                    <thead>
                        <tr>
                            <th>Gift</th>
                            <th>Quantity</th>
                            <th>Unit Price</th>
                            <th>Total</th>
                        </tr>
                    </thead>
                    <tbody>${itemsHtml}</tbody>
                </table>

                <h3>Payment Summary</h3>
                <p>Subtotal: ${formatGiftPrice(order.subtotal)}</p>
                <p>Delivery: ${formatGiftPrice(order.deliveryFee)}</p>
                <h2>Total Paid: ${formatGiftPrice(order.total)}</h2>

                <h3>Sender Details</h3>
                <p>Name: ${escapeHtml(order.senderName)}</p>
                <p>WhatsApp: ${escapeHtml(order.senderWhatsApp)}</p>
                <p>Email: ${escapeHtml(order.senderEmail)}</p>

                <h3>Client Details</h3>
                <p>Name: ${escapeHtml(order.recipientName)}</p>
                <p>Email: ${escapeHtml(order.recipientEmail || "Not provided")}</p>
                <p>Address: ${escapeHtml(order.recipientAddress)}</p>

                <h3>Gift Message</h3>
                <p>${escapeHtml(order.message || "No message provided.")}</p>
            </div>
        `;

        console.log("Attempting to send email through Resend...");

        const result = await sendEmail({
            to: process.env.NOTIFICATION_EMAIL,
            subject: `New Gift Order - ${order.orderId}`,
            html,
        });

        console.log("Resend email result:", result);
        console.log("========== EMAIL SENT ==========");

        return result;

    } catch (error) {
        console.error("========== EMAIL FAILED ==========");
        console.error("Error:", error.message);
        console.error("========== END EMAIL ERROR ==========");

        throw error;
    }
};




/*
========================================
CUSTOMER: PURCHASE GIFTS
========================================
*/

// exports.purchaseGifts = async (req, res) => {
//     const session = await mongoose.startSession();

//     try {
//         const {
//             items,
//             senderName,
//             senderWhatsApp,
//             senderEmail,
//             recipientName,
//             recipientEmail,
//             recipientAddress,
//             message,
//         } = req.body;

//         const userId = req.user?._id || req.user?.id;

//         // Authentication
//         if (!userId) {
//             return res.status(401).json({
//                 success: false,
//                 message: "Authentication required.",
//             });
//         }

//         // Cart validation
//         if (!Array.isArray(items) || items.length === 0) {
//             return res.status(400).json({
//                 success: false,
//                 message: "Your gift cart is empty.",
//             });
//         }

//         // Required field validation
//         // recipientEmail is intentionally optional.
//         if (
//             !senderName?.trim() ||
//             !senderWhatsApp?.trim() ||
//             !senderEmail?.trim() ||
//             !recipientName?.trim() ||
//             !recipientAddress?.trim()
//         ) {
//             return res.status(400).json({
//                 success: false,
//                 message: "Please complete all required fields.",
//             });
//         }

//         // Validate optional client email if supplied.
//         const clientEmail = recipientEmail?.trim() || "";

//         if (
//             clientEmail &&
//             !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clientEmail)
//         ) {
//             return res.status(400).json({
//                 success: false,
//                 message: "Please enter a valid client email address.",
//             });
//         }

//         // Validate and consolidate quantities.
//         const quantities = new Map();

//         for (const item of items) {
//             const { productId, quantity } = item;

//             if (!mongoose.Types.ObjectId.isValid(productId)) {
//                 return res.status(400).json({
//                     success: false,
//                     message: "Invalid gift product.",
//                 });
//             }

//             if (
//                 !Number.isSafeInteger(Number(quantity)) ||
//                 Number(quantity) < 1 ||
//                 Number(quantity) > 100
//             ) {
//                 return res.status(400).json({
//                     success: false,
//                     message: "Invalid gift quantity.",
//                 });
//             }

//             const id = String(productId);

//             const newQuantity =
//                 (quantities.get(id) || 0) + Number(quantity);

//             if (newQuantity > 100) {
//                 return res.status(400).json({
//                     success: false,
//                     message: "Maximum quantity per gift is 100.",
//                 });
//             }

//             quantities.set(id, newQuantity);
//         }

//         let createdOrder;

//         await session.withTransaction(async () => {
//             const giftIds = [...quantities.keys()];

//             // Retrieve actual gift information from database.
//             const gifts = await Gift.find({
//                 _id: { $in: giftIds },
//                 isActive: true,
//             }).session(session);

//             if (gifts.length !== giftIds.length) {
//                 const error = new Error(
//                     "One or more gifts are unavailable."
//                 );

//                 error.statusCode = 400;
//                 throw error;
//             }

//             // Build trusted order items.
//             const orderItems = gifts.map((gift) => {
//                 const quantity = quantities.get(
//                     gift._id.toString()
//                 );

//                 const price = Number(gift.price);

//                 return {
//                     giftId: gift._id,
//                     name: gift.name,
//                     image: gift.image,
//                     price,
//                     quantity,
//                     lineTotal: price * quantity,
//                 };
//             });

//             const subtotal = orderItems.reduce(
//                 (sum, item) => sum + item.lineTotal,
//                 0
//             );

//             const deliveryFee = 0;
//             const total = subtotal + deliveryFee;

//             if (!Number.isSafeInteger(total) || total <= 0) {
//                 const error = new Error("Invalid order total.");

//                 error.statusCode = 400;
//                 throw error;
//             }

//             // Deduct payment from user's main wallet.
//             const updatedUser = await User.findOneAndUpdate(
//                 {
//                     _id: userId,
//                     wallet: { $gte: total },
//                 },
//                 {
//                     $inc: {
//                         wallet: -total,
//                     },
//                 },
//                 {
//                     new: true,
//                     session,
//                 }
//             );

//             if (!updatedUser) {
//                 const error = new Error(
//                     "Insufficient main wallet balance."
//                 );

//                 error.statusCode = 400;
//                 throw error;
//             }

//             // Generate unique order reference.
//             const orderId =
//                 "GFT-" +
//                 Date.now() +
//                 "-" +
//                 crypto.randomBytes(4)
//                     .toString("hex")
//                     .toUpperCase();

//             // Create order after successful wallet deduction.
//             const orders = await GiftOrder.create(
//                 [
//                     {
//                         user: userId,
//                         orderId,
//                         items: orderItems,

//                         // Sender Information
//                         senderName: senderName.trim(),
//                         senderWhatsApp: senderWhatsApp.trim(),
//                         senderEmail: senderEmail.trim(),

//                         // Client Information
//                         recipientName: recipientName.trim(),
//                         recipientEmail: clientEmail,
//                         recipientAddress: recipientAddress.trim(),

//                         // Gift Message
//                         message: message?.trim() || "",

//                         subtotal,
//                         deliveryFee,
//                         total,

//                         paymentMethod: "main_wallet",
//                         paymentStatus: "successful",
//                         deliveryStatus: "Processing",

//                         balanceAfter: updatedUser.wallet,
//                     },
//                 ],
//                 { session }
//             );

//             createdOrder = orders[0];
//         });

//         return res.status(201).json({
//             success: true,
//             message: "Gift order placed successfully.",
//             order: createdOrder,
//             balance: createdOrder.balanceAfter,
//         });

//     } catch (error) {
//         console.error("Gift purchase error:", error);

//         return res.status(error.statusCode || 500).json({
//             success: false,
//             message: error.statusCode
//                 ? error.message
//                 : "Unable to process gift purchase.",
//         });

//     } finally {
//         await session.endSession();
//     }
// };


exports.purchaseGifts = async (req, res) => {
    const session = await mongoose.startSession();

    try {
        const {
            items,
            senderName,
            senderWhatsApp,
            senderEmail,
            recipientName,
            recipientEmail,
            recipientAddress,
            message,
        } = req.body;

        const userId = req.user?._id || req.user?.id;

        // Authentication
        if (!userId) {
            return res.status(401).json({
                success: false,
                message: "Authentication required.",
            });
        }

        // Cart validation
        if (!Array.isArray(items) || items.length === 0) {
            return res.status(400).json({
                success: false,
                message: "Your gift cart is empty.",
            });
        }

        // Required fields
        if (
            !senderName?.trim() ||
            !senderWhatsApp?.trim() ||
            !senderEmail?.trim() ||
            !recipientName?.trim() ||
            !recipientAddress?.trim()
        ) {
            return res.status(400).json({
                success: false,
                message: "Please complete all required fields.",
            });
        }

        // Optional client email
        const clientEmail = recipientEmail?.trim() || "";

        if (
            clientEmail &&
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clientEmail)
        ) {
            return res.status(400).json({
                success: false,
                message: "Please enter a valid client email address.",
            });
        }

        // Validate and consolidate quantities
        const quantities = new Map();

        for (const item of items) {
            const { productId, quantity } = item;

            if (!mongoose.Types.ObjectId.isValid(productId)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid gift product.",
                });
            }

            if (
                !Number.isSafeInteger(Number(quantity)) ||
                Number(quantity) < 1 ||
                Number(quantity) > 100
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid gift quantity.",
                });
            }

            const id = String(productId);

            const newQuantity =
                (quantities.get(id) || 0) + Number(quantity);

            if (newQuantity > 100) {
                return res.status(400).json({
                    success: false,
                    message: "Maximum quantity per gift is 100.",
                });
            }

            quantities.set(id, newQuantity);
        }

        let createdOrder;

        // MongoDB transaction
        await session.withTransaction(async () => {
            const giftIds = [...quantities.keys()];

            const gifts = await Gift.find({
                _id: { $in: giftIds },
                isActive: true,
            }).session(session);

            if (gifts.length !== giftIds.length) {
                const error = new Error(
                    "One or more gifts are unavailable."
                );

                error.statusCode = 400;
                throw error;
            }

            // Build trusted order items
            const orderItems = gifts.map((gift) => {
                const quantity = quantities.get(
                    gift._id.toString()
                );

                const price = Number(gift.price);

                return {
                    giftId: gift._id,
                    name: gift.name,
                    image: gift.image,
                    price,
                    quantity,
                    lineTotal: price * quantity,
                };
            });

            const subtotal = orderItems.reduce(
                (sum, item) => sum + item.lineTotal,
                0
            );

            const deliveryFee = 0;
            const total = subtotal + deliveryFee;

            if (!Number.isSafeInteger(total) || total <= 0) {
                const error = new Error("Invalid order total.");

                error.statusCode = 400;
                throw error;
            }

            // Deduct from main wallet
            const updatedUser = await User.findOneAndUpdate(
                {
                    _id: userId,
                    wallet: { $gte: total },
                },
                {
                    $inc: {
                        wallet: -total,
                    },
                },
                {
                    new: true,
                    session,
                }
            );

            if (!updatedUser) {
                const error = new Error(
                    "Insufficient main wallet balance."
                );

                error.statusCode = 400;
                throw error;
            }

            // Generate order reference
            const orderId =
                "GFT-" +
                Date.now() +
                "-" +
                crypto.randomBytes(4)
                    .toString("hex")
                    .toUpperCase();

            // Create order
            const orders = await GiftOrder.create(
                [
                    {
                        user: userId,
                        orderId,
                        items: orderItems,

                        senderName: senderName.trim(),
                        senderWhatsApp: senderWhatsApp.trim(),
                        senderEmail: senderEmail.trim(),

                        recipientName: recipientName.trim(),
                        recipientEmail: clientEmail,
                        recipientAddress: recipientAddress.trim(),

                        message: message?.trim() || "",

                        subtotal,
                        deliveryFee,
                        total,

                        paymentMethod: "main_wallet",
                        paymentStatus: "successful",
                        deliveryStatus: "Processing",

                        balanceAfter: updatedUser.wallet,
                    },
                ],
                { session }
            );

            createdOrder = orders[0];
        });

        // Transaction has committed successfully.
        // Send admin notification outside the transaction.
        try {
            await sendGiftOrderNotification(
                createdOrder.toObject()
            );

            console.log(
                `Gift order notification sent: ${createdOrder.orderId}`
            );
        } catch (emailError) {
            console.error(
                `Gift order email failed for ${createdOrder.orderId}:`,
                emailError.message
            );
        }

        return res.status(201).json({
            success: true,
            message: "Gift order placed successfully.",
            order: createdOrder,
            balance: createdOrder.balanceAfter,
        });

    } catch (error) {
        console.error("Gift purchase error:", error);

        return res.status(error.statusCode || 500).json({
            success: false,
            message: error.statusCode
                ? error.message
                : "Unable to process gift purchase.",
        });

    } finally {
        await session.endSession();
    }
};


/*
========================================
CUSTOMER: GET GIFT HISTORY
========================================
*/

exports.getGiftHistory = async (req, res) => {
  try {
    const userId = req.user?._id || req.user?.id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    const page = Math.max(
      1,
      parseInt(req.query.page, 10) || 1
    );

    const limit = Math.min(
      50,
      Math.max(1, parseInt(req.query.limit, 10) || 10)
    );

    const skip = (page - 1) * limit;

    const [orders, totalOrders] = await Promise.all([
      GiftOrder.find({ user: userId })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),

      GiftOrder.countDocuments({ user: userId }),
    ]);

    return res.status(200).json({
      success: true,
      orders,
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(totalOrders / limit),
        totalOrders,
        limit,
      },
    });

  } catch (error) {
    console.error("Gift history error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve gift history.",
    });
  }
};


/*
========================================
CUSTOMER: GET SINGLE GIFT ORDER
========================================
*/

exports.getGiftOrder = async (req, res) => {
  try {
    const userId = req.user?._id || req.user?.id;

    const order = await GiftOrder.findOne({
      orderId: req.params.orderId,
      user: userId,
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Gift order not found.",
      });
    }

    return res.status(200).json({
      success: true,
      order,
    });

  } catch (error) {
    console.error("Get gift order error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve gift order.",
    });
  }
};
