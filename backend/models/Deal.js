const mongoose = require("mongoose");
const Joi = require("joi");

const dealsSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    userDetail: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "UserDetail",
      required: true
    },


    equity: {
      type: Number
    },

    status: {
      type: String,
      enum: ["proposed", "active", "completed", "cancelled"],
      default: "proposed"
    },
    date:{
        type: Date,
        default: Date.now
    }
  }
);

const Deals = mongoose.model("Deals", dealsSchema);

function validateDeal(deal) {
    const Schema = Joi.object({
        user: Joi.string().required(),
        userDetail: Joi.string().required(),
        equity: Joi.number(),
        status: Joi.string().valid("proposed", "active", "completed", "cancelled")
    });
    return Schema.validate(deal);
}

module.exports.Deals = Deals;
module.exports.validateDeal = validateDeal;