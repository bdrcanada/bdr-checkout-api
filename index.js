const express = require("express");
const cors = require("cors");
const Stripe = require("stripe");

const app = express();
app.use(cors());
app.use(express.json());

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

const PRODUCTS = {
  "retatrutide":          { name: "Retatrutide",                  priceCAD: 245 },
  "semaglutide":          { name: "Semaglutide",                  priceCAD: 160 },
  "bpc-157-tb-500":       { name: "BPC-157 / TB-500",             priceCAD: 160 },
  "cjc-1295-ipamorelin":  { name: "CJC-1295 / Ipamorelin",        priceCAD: 160 },
  "glow-70":              { name: "Glow Blend",                   priceCAD: 160 },
  "klow-blend":           { name: "Klow Blend",                   priceCAD: 250 },
  "glutathione":          { name: "Glutathione 1500MG",           priceCAD: 120 },
  "nad-plus":             { name: "NAD+ 500MG",                   priceCAD: 140 },
  "selank":               { name: "Selank",                       priceCAD: 120 },
  "semax":                { name: "Semax",                        priceCAD: 120 },
  "mots-c":               { name: "MOTS-C",                       priceCAD: 160 },
  "epithalon":            { name: "Epithalon",                    priceCAD: 120 },
  "bac-water":            { name: "BAC Water",                    priceCAD:  25 },
  "tb-500":               { name: "TB-500",                       priceCAD: 120 },
  "bpc-157":              { name: "BPC-157",                      priceCAD: 120 },
  "tirzepatide":          { name: "Tirzepatide",                  priceCAD: 245 },
  "aod-9604":             { name: "AOD-9604",                     priceCAD: 120 },
  "ipamorelin":           { name: "Ipamorelin",                   priceCAD: 120 },
  "ghrp-6":               { name: "GHRP-6",                       priceCAD: 120 },
  "pt-141":               { name: "PT-141",                       priceCAD: 120 },
  "kisspeptin":           { name: "Kisspeptin",                   priceCAD: 120 },
};

const SITE_URL = process.env.SITE_URL || "https://www.bdrcanada.ca";

app.post("/create-checkout", async (req, res) => {
  try {
    const { items } = req.body;
    if (!items || items.length === 0) {
      return res.status(400).json({ error: "No items provided" });
    }

    const lineItems = [];
    let subtotal = 0;

    for (const item of items) {
      const product = PRODUCTS[item.id];
      if (!product) continue;
      subtotal += product.priceCAD * item.quantity;
      lineItems.push({
        price_data: {
          currency: "cad",
          product_data: { name: product.name },
          unit_amount: Math.round(product.priceCAD * 100),
        },
        quantity: item.quantity,
      });
    }

    if (lineItems.length === 0) {
      return res.status(400).json({ error: "No valid products" });
    }

    // $15 shipping on orders under $300 CAD
    if (subtotal < 300) {
      lineItems.push({
        price_data: {
          currency: "cad",
          product_data: { name: "Shipping — Canada Post Tracked" },
          unit_amount: 1500,
        },
        quantity: 1,
      });
    }

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ["card"],
      line_items: lineItems,
      mode: "payment",
      success_url: `${SITE_URL}/thank-you`,
      cancel_url: `${SITE_URL}/`,
      shipping_address_collection: { allowed_countries: ["CA"] },
      phone_number_collection: { enabled: true },
      customer_creation: "always",
      invoice_creation: { enabled: true },
    });

    res.json({ url: session.url });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get("/health", (_, res) => res.json({ ok: true }));

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`BDR checkout API running on port ${PORT}`));
