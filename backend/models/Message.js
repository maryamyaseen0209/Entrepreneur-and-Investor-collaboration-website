const mongoose = require("mongoose");
const Joi = require("joi");


const messageSchema = new mongoose.Schema({
    senderId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
    },
    recieverId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,

    },
    message: {
        type: String,
        required: true,

    }
    
}, {timestamps: true});

const Message = mongoose.model('Message', messageSchema);

function validateMessage(message) {
    const Schema = Joi.object({
        senderId: Joi.string().required(),
        recieverId: Joi.string().required(),
        message: Joi.string().required(),
    })

    return Schema.validate(message);
}


module.exports.Message = Message;
module.exports.validateMessage = validateMessage;