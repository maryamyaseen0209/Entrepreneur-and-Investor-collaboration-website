const mongoose = require("mongoose");
const Joi = require("joi");

const userDetailsSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    about: String,
    overview: String,
    image: String,
    fund : String,
    investment: String,
    stage: String,
    interests: String,
    companyName: String,
    location: String
  }
);

const UserDetails = mongoose.model("UserDetails", userDetailsSchema);

function validateUserDetails(userDetails) {
    const Schema = Joi.object({
        user: Joi.string().required(),
        about: Joi.string().allow(""),
        companyName: Joi.string().allow(""),
        fund: Joi.string().allow(""),
        overview: Joi.string().allow(""),
        image: Joi.string().allow(""),
        investment: Joi.string().allow(""),
        stage: Joi.string().allow(""),
        interests: Joi.string().allow(""),
        location: Joi.string().allow("")
    });
    return Schema.validate(userDetails);
}

module.exports.UserDetails = UserDetails;
module.exports.validateUserDetails = validateUserDetails;