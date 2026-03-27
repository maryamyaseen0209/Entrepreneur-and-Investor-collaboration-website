const mongoose = require("mongoose");
const Joi = require("joi");

const userSchema = new mongoose.Schema({
  name: String,
  email: { type: String },
  password: { type: String },
  date: {
    type: Date,
    default: Date.now(),
  },
  role: {
    type: String,
    default: "Entrepreneur",
  },
});

const User = mongoose.model("User", userSchema);

function validateUser(user) {
  const Schema = Joi.object({
    name: Joi.string().required(),
    email: Joi.string().required(),
    password: Joi.string().required(),
    role: Joi.string(),
  });

  return Schema.validate(user);
}

module.exports.User = User;
module.exports.validateUser = validateUser;
