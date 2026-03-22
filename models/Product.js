const mongoose = require("mongoose");

const productSchema = new mongoose.Schema({

name:String,

category:{
type:String,
enum:["Light/Everyday","Heavy/Evening","Fresh/Green","Rosy/Jasmine"]
},

  variants: {
    type: [{
      size: { type: String, enum: ['50ml', '100ml'] },
      price: { type: Number },
      stock: { type: Number, default: 0 }
    }],
    default: [
      { size: '50ml', price: 499, stock: 100 },
      { size: '100ml', price: 799, stock: 100 }
    ]
  },

image:String,

description:String,

isBestseller:{
type:Boolean,
default:false
}

});

module.exports = mongoose.model("Product",productSchema);