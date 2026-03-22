const express = require("express");
const router = express.Router();
const Order = require("../models/Order");
const { protect, admin } = require("../middleware/authMiddleware");
const { sendOrderReceiptEmail } = require("../utils/emailService");

// Place new order
router.post("/", protect, async(req,res)=>{
  try {
    const order = new Order({ ...req.body, user: req.user._id });
    
    // Simulate Shiprocket API Awb/Tracking unit generation upon placed order
    order.awb = 'SR' + Math.floor(10000000 + Math.random() * 90000000);
    order.trackingUrl = `https://shiprocket.co/tracking/${order.awb}`;
    
    // Assuming placing order triggers processing
    order.status = 'Processing';

    await order.save();
    
    // Send email asynchronously
    sendOrderReceiptEmail(req.user.email, req.user.name, order).catch(console.error);
    
    res.json(order);
  } catch(err) {
    res.status(500).json({message: err.message});
  }
});

// Get logged-in user's orders
router.get("/myorders", protect, async(req,res)=>{
  const orders = await Order.find({ user: req.user._id }).sort("-createdAt");
  res.json(orders);
});

// Get all orders (Admin Only)
router.get("/admin/all", protect, admin, async(req,res)=>{
  const orders = await Order.find({}).populate("user", "id name email").sort("-createdAt");
  res.json(orders);
});

// Update order status (Admin Only)
router.put("/admin/:id/status", protect, admin, async(req,res)=>{
  const order = await Order.findById(req.params.id);
  if(order) {
    order.status = req.body.status || order.status;
    order.trackingUrl = req.body.trackingUrl || order.trackingUrl;
    order.awb = req.body.awb || order.awb;
    await order.save();
    res.json(order);
  } else {
    res.status(404).json({ message: "Order not found" });
  }
});

module.exports = router;