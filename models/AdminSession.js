const mongoose = require('mongoose');
module.exports = mongoose.model('AdminSession', new mongoose.Schema({digest:{type:String,unique:true,required:true},expiresAt:{type:Date,expires:0,required:true}}));
