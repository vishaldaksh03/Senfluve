const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const path = require("path");
const Razorpay = require("razorpay");
require("dotenv").config();

const productRoutes = require("./routes/productRoutes");
const orderRoutes = require("./routes/orderRoutes");
const authRoutes = require("./routes/authRoutes");

const app = express();

app.use(express.json());
app.use(cors());

app.use(express.static(path.join(__dirname,"public")));

mongoose.connect(process.env.MONGO_URI)
.then(()=>console.log("MongoDB Connected"))
.catch(err=>console.log(err));

app.use("/api/products",productRoutes);
app.use("/api/orders",orderRoutes);
app.use("/api/auth", authRoutes);

/* Razorpay instance */

const razorpay = new Razorpay({
key_id:process.env.RAZORPAY_KEY,
key_secret:process.env.RAZORPAY_SECRET
});

/* Create Razorpay order */

app.post("/api/payment/create-order",async(req,res)=>{

try{

const options={
amount:req.body.amount*100,
currency:"INR"
};

const order=await razorpay.orders.create(options);

res.json(order);

}catch(err){

res.status(500).json({error:err.message});

}

});

const PORT=process.env.PORT || 3000;

app.listen(PORT,()=>{
console.log(`Server running on http://localhost:${PORT}`);
});