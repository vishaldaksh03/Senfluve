const mongoose = require("mongoose");

const orderSchema = new mongoose.Schema({

user:{
type:mongoose.Schema.Types.ObjectId,
required:true,
ref:"User"
},

customerName:String,

phone:String,

address:String,

trackingUrl: String,
awb: String,

paymentMethod: { type: String, required: true, default: 'COD' },
paymentResult: { id: String, status: String, update_time: String },
isPaid: { type: Boolean, default: false },
paidAt: { type: Date },

items:[
{
productId:String,
name:String,
price:Number
}
],

total:Number,

status:{
type:String,
default:"Placed"
},

createdAt:{
type:Date,
default:Date.now
}

});

module.exports = mongoose.model("Order",orderSchema);