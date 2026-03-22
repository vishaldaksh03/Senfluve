const express = require("express");
const router = express.Router();
const Product = require("../models/Product");

router.get("/",async(req,res)=>{

const products = await Product.find();
res.json(products);

});

router.get("/:id",async(req,res)=>{

const product = await Product.findById(req.params.id);
res.json(product);

});

router.get("/category/:cat",async(req,res)=>{

const products = await Product.find({category:req.params.cat});
res.json(products);

});

const { protect, admin } = require("../middleware/authMiddleware");

router.post("/admin/add", protect, admin, async(req,res)=>{

const product = new Product(req.body);
await product.save();

res.json({message:"Product added"});

});

router.put("/admin/update/:id", protect, admin, async(req,res)=>{

await Product.findByIdAndUpdate(req.params.id,req.body);

res.json({message:"Updated"});

});

router.delete("/admin/delete/:id", protect, admin, async(req,res)=>{

await Product.findByIdAndDelete(req.params.id);

res.json({message:"Deleted"});

});

module.exports = router;