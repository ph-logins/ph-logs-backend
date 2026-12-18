
// const mongoose = require("mongoose");

// const giftOrderSchema = new mongoose.Schema(
//   {
//     user: {
//       type: mongoose.Schema.Types.ObjectId,
//       ref: "User",
//       required: true,
//       index: true,
//     },

//     orderId: {
//       type: String,
//       required: true,
//       unique: true,
//     },

//     items: [
//       {
//         giftId: {
//           type: mongoose.Schema.Types.ObjectId,
//           ref: "Gift",
//           required: true,
//         },
//         name: {
//           type: String,
//           required: true,
//         },
//         image: {
//           type: String,
//           default: "",
//         },
//         price: {
//           type: Number,
//           required: true,
//         },
//         quantity: {
//           type: Number,
//           required: true,
//           min: 1,
//         },
//         lineTotal: {
//           type: Number,
//           required: true,
//         },
//       },
//     ],

//     senderEmail: {
//       type: String,
//       required: true,
//       trim: true,
//     },

//     recipientName: {
//       type: String,
//       required: true,
//       trim: true,
//     },

//     recipientEmail: {
//       type: String,
//       required: true,
//       trim: true,
//     },

//     recipientAddress: {
//       type: String,
//       required: true,
//       trim: true,
//     },

//     message: {
//       type: String,
//       default: "",
//       maxlength: 300,
//     },

//     subtotal: {
//       type: Number,
//       required: true,
//     },

//     deliveryFee: {
//       type: Number,
//       default: 0,
//     },

//     total: {
//       type: Number,
//       required: true,
//     },

//     paymentMethod: {
//       type: String,
//       default: "main_wallet",
//     },

//     paymentStatus: {
//       type: String,
//       enum: ["successful", "failed"],
//       default: "successful",
//     },

//     deliveryStatus: {
//       type: String,
//       enum: [
//         "Processing",
//         "Pending",
//         "Delivered",
//         "Cancelled",
//       ],
//       default: "Processing",
//     },

//     balanceAfter: {
//       type: Number,
//       required: true,
//     },
//   },
//   {
//     timestamps: true,
//   }
// );

// module.exports = mongoose.model("GiftOrder", giftOrderSchema);



const mongoose = require("mongoose");

const giftOrderSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true,
        },

        orderId: {
            type: String,
            required: true,
            unique: true,
        },

        items: [
            {
                giftId: {
                    type: mongoose.Schema.Types.ObjectId,
                    ref: "Gift",
                    required: true,
                },
                name: {
                    type: String,
                    required: true,
                },
                image: {
                    type: String,
                    default: "",
                },
                price: {
                    type: Number,
                    required: true,
                },
                quantity: {
                    type: Number,
                    required: true,
                    min: 1,
                },
                lineTotal: {
                    type: Number,
                    required: true,
                },
            },
        ],

        // Sender Information
        senderName: {
            type: String,
            required: true,
            trim: true,
        },

        senderWhatsApp: {
            type: String,
            required: true,
            trim: true,
        },

        senderEmail: {
            type: String,
            required: true,
            trim: true,
        },

        // Client Information
        recipientName: {
            type: String,
            required: true,
            trim: true,
        },

        recipientEmail: {
            type: String,
            default: "",
            trim: true,
        },

        recipientAddress: {
            type: String,
            required: true,
            trim: true,
        },

        message: {
            type: String,
            default: "",
            maxlength: 300,
        },

        subtotal: {
            type: Number,
            required: true,
        },

        deliveryFee: {
            type: Number,
            default: 0,
        },

        total: {
            type: Number,
            required: true,
        },

        paymentMethod: {
            type: String,
            default: "main_wallet",
        },

        paymentStatus: {
            type: String,
            enum: ["successful", "failed"],
            default: "successful",
        },

        deliveryStatus: {
            type: String,
            enum: [
                "Processing",
                "Pending",
                "Delivered",
                "Cancelled",
            ],
            default: "Processing",
        },

        balanceAfter: {
            type: Number,
            required: true,
        },
    },
    {
        timestamps: true,
    }
);

module.exports = mongoose.model("GiftOrder", giftOrderSchema);
