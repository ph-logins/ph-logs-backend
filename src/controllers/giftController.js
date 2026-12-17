
const Gift = require("../models/Gift");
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
