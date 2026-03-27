const mongoose = require("mongoose");
const Joi = require("joi");

const collaborationRequestSchema = new mongoose.Schema({
  sender: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  receiver: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  message: { type: String, default: "Interested in collaborating" },
  status: { type: String, enum: ["pending", "accepted", "rejected"], default: "pending" },
  createdAt: { type: Date, default: Date.now }
});

const CollaborationRequest = mongoose.model("CollaborationRequest", collaborationRequestSchema);

function validateCollaborationReq(data) {
  const schema = Joi.object({
    sender: Joi.string().required(),
    receiver: Joi.string().required(),
    message: Joi.string().optional(),
    status: Joi.string().valid("pending", "accepted", "rejected").optional()
  });
  return schema.validate(data);
}

module.exports = {
  CollaborationRequest,
  validateCollaborationReq
};