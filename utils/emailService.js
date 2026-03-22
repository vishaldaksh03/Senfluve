const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER || 'abcperfumes@gmail.com',
    pass: process.env.EMAIL_PASS || 'your_app_password'
  }
});

const sendRegistrationEmail = async (email, name) => {
  try {
    await transporter.sendMail({
      from: '"ABC Perfumes" <abcperfumes@gmail.com>',
      to: email,
      subject: 'Welcome to ABC Perfumes!',
      html: `<h1>Welcome ${name}!</h1><p>Thank you for registering at ABC Perfumes. Enjoy our premium fragrances.</p>`
    });
  } catch (error) {
    console.error("Error sending registration email", error);
  }
};

const sendOrderReceiptEmail = async (email, name, order) => {
  try {
    await transporter.sendMail({
      from: '"ABC Perfumes" <abcperfumes@gmail.com>',
      to: email,
      subject: `Order Confirmation - ${order.awb || order._id}`,
      html: `<h1>Thank you for your order, ${name}!</h1>
             <p>Your order total is ₹${order.total}. Payment Method: ${order.paymentMethod}</p>
             <p>We've begun processing your order. You can track your shipment here: <br/>
             <a href="${order.trackingUrl}">${order.trackingUrl}</a></p>`
    });
  } catch (error) {
    console.error("Error sending order receipt email", error);
  }
};

module.exports = { sendRegistrationEmail, sendOrderReceiptEmail };
