const mongoose = require("mongoose");
const Joi = require("joi");


const documentSchema = new mongoose.Schema({
    fileName: {
        type: String,
    },
    type: {
        type: String,
    },
    size: {
        type: String,
    },
    url: {
        type: String
    },
    date: {
        type: Date,
        default: Date.now(),
    },
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }
});

const Document = mongoose.model('Document', documentSchema);

function validateDocument(document) {
    const Schema = Joi.object({
        fileName: Joi.string(),
        type: Joi.string(),
        size: Joi.string(),
        url: Joi.string(),
        userId: Joi.string(),
    });
    return Schema.validate(document);
}



module.exports.Document = Document;
module.exports.validateDocument = validateDocument;