const mongoose = require("mongoose");
const Joi = require("joi");


const calendarSchema = new mongoose.Schema({
    title: {
        type: String,
    },
    start: {
        type: Date,
    },
    end: {
        type: Date,
    }
    
});

const Calendar = mongoose.model('Calendar', calendarSchema);

function validateCalendar(calendar) {
    const Schema = Joi.object({
        title: Joi.string(),
        start: Joi.date(),
        end: Joi.date(),
    })

    return Schema.validate(calendar);
}


module.exports.Calendar = Calendar;
module.exports.validateCalendar = validateCalendar;