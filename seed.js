const mongoose = require("mongoose");
const Product = require("./models/Product");

mongoose.connect("mongodb://127.0.0.1:27017/abcPerfumes");

const products=[

{
name:"Aura",
category:"Light/Everyday",
price100ml:799,
price25mlGift:299,
image:"/images/aura.png",
description:"For a light, everyday scent"
},

{
name:"Midnight Silk",
category:"Heavy/Evening",
price100ml:799,
price25mlGift:299,
image:"/images/midnight-silk.png",
description:"For a heavy, evening scent"
},

{
name:"Dawn Dew",
category:"Fresh/Green",
price100ml:799,
price25mlGift:299,
image:"/images/dawn-dew.png",
description:"For your fresh/green Olivene scent"
},

{
name:"Eternal Bloom",
category:"Rosy/Jasmine",
price100ml:799,
price25mlGift:299,
image:"/images/eternal-bloom.png",
description:"For your Rosy/Jasmine scents"
}

];

async function seed(){

await Product.deleteMany();

await Product.insertMany(products);

console.log("Products inserted");

process.exit();

}

seed();