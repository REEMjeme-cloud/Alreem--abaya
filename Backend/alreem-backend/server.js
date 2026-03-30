const express = require("express");
const dotenv = require("dotenv");
const cors = require("cors");

dotenv.config();

require("./config/db");

const app = express();

app.use(cors());
app.use(express.json());
app.use("/uploads", express.static("uploads"));

// ROUTES
const userRoutes = require("./routes/users");
const abayasRoutes = require("./routes/abayas");
const orderRoutes = require("./routes/orders");
const designerProfilesRoutes = require("./routes/designerProfiles");
const messagesRoutes = require("./routes/messages");
const paymentsRoutes = require("./routes/payments");
const customOrdersRoutes = require("./routes/customOrders");
const designerRoutes = require("./routes/designers");


app.use("/api/users", userRoutes);
app.use("/api/abayas", abayasRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/designer-profiles", designerProfilesRoutes);
app.use("/api/messages", messagesRoutes);
app.use("/api/payments", paymentsRoutes);
app.use("/api/custom-orders", customOrdersRoutes);
app.use("/api/designers", designerRoutes);
app.use("/uploads", express.static("uploads"));



app.get("/", (req, res) => {
  res.send("Alreem Backend API running with MySQL...");
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
