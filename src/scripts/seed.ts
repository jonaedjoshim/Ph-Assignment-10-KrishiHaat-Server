import mongoose from "mongoose";

import { env } from "../config/env.js";
import { resolveMongoUri } from "../lib/mongo-uri.js";
import { Batch } from "../modules/batch/batch.model.js";
import { Crop } from "../modules/crop/crop.model.js";
import { Order } from "../modules/order/order.model.js";
import { Payment } from "../modules/payment/payment.model.js";

// Demo seed data for examination: 8 crops, 10 batches covering every status
// (open, sold out, dispatched, delivered, cancelled), paid orders + payments.
// Idempotent: only seed-marked documents (crop names, KH-SEED batch codes,
// KHSEED tran ids) are removed before inserting, so a re-run is safe.

const OPERATORS = {
  mango: {
    email: "farmer@demo-krishi.com",
    name: "Farmer Demo",
    farmName: "Barind Mango Growers",
  },
  honey: {
    email: "pending@demo-krishi.com",
    name: "Pending Farmer",
    farmName: "Sundarbans Honey Collective",
  },
} as const;

const BUYERS = {
  main: {
    email: "customer@demo-krishi.com",
    name: "Customer Demo",
    phone: "01700000001",
    deliveryDistrict: "Dhaka",
    deliveryAddress: "House 12, Road 5, Dhanmondi, Dhaka",
  },
  second: {
    email: "customer@demo-krishi.com",
    name: "Customer Demo",
    phone: "01700000002",
    deliveryDistrict: "Chattogram",
    deliveryAddress: "House 3, Agrabad, Chattogram",
  },
} as const;

type SeedCrop = {
  name: string;
  category: "Fruit" | "Vegetable" | "Rice & Grain" | "Fish" | "Honey & Dairy" | "Spice";
  season: string;
  image: string;
  description: string;
};

const CROPS: SeedCrop[] = [
  {
    name: "Himsagar Mango",
    category: "Fruit",
    season: "May to July",
    image:
      "https://images.unsplash.com/photo-1553279768-865429fa0078?auto=format&fit=crop&w=1200&q=80",
    description: "The famous Rajshahi Himsagar, naturally ripened and honey-sweet.",
  },
  {
    name: "Langra Mango",
    category: "Fruit",
    season: "June to August",
    image:
      "https://images.unsplash.com/photo-1490474418585-ba9bad8fd0ea?auto=format&fit=crop&w=1200&q=80",
    description: "Langra mangoes from Chapai Nawabganj, picked on order.",
  },
  {
    name: "Lychee",
    category: "Fruit",
    season: "May to June",
    image:
      "https://images.unsplash.com/photo-1461354464878-ad92f492a5a0?auto=format&fit=crop&w=1200&q=80",
    description: "Juicy Dinajpur lychees, harvested in the early morning.",
  },
  {
    name: "Chinigura Aromatic Rice",
    category: "Rice & Grain",
    season: "November to January",
    image:
      "https://images.unsplash.com/photo-1625246333195-78d9c38ad449?auto=format&fit=crop&w=1200&q=80",
    description: "Fragrant Chinigura rice from Naogaon, the polao rice of choice.",
  },
  {
    name: "Sundarbans Honey",
    category: "Honey & Dairy",
    season: "Year-round",
    image:
      "https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?auto=format&fit=crop&w=1200&q=80",
    description: "Raw kholisha flower honey collected by Sundarbans forest collectors.",
  },
  {
    name: "Hilsha Fish",
    category: "Fish",
    season: "August to October",
    image:
      "https://images.unsplash.com/photo-1500937386664-56d1dfef3854?auto=format&fit=crop&w=1200&q=80",
    description: "Padma river hilsha, caught and iced the same morning.",
  },
  {
    name: "Malta Orange",
    category: "Fruit",
    season: "December to February",
    image:
      "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1200&q=80",
    description: "Sweet Malta oranges from Sylhet hillside orchards.",
  },
  {
    name: "Bogura Potato",
    category: "Vegetable",
    season: "January to March",
    image:
      "https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1200&q=80",
    description: "Freshly dug Bogura potatoes, sorted and bagged on the farm.",
  },
];

const daysFromNow = (days: number) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date;
};

type SeedOrder = { buyer: keyof typeof BUYERS; quantityKg: number; cardType: string };

type SeedBatch = {
  code: string;
  cropName: string;
  title: string;
  operator: keyof typeof OPERATORS;
  district: string;
  harvestInDays: number;
  totalKg: number;
  pricePerKg: number;
  minOrderKg: number;
  deliveryCharge: number;
  status: "open" | "dispatched" | "delivered" | "cancelled";
  description: string;
  orders: SeedOrder[];
};

const BATCHES: SeedBatch[] = [
  {
    code: "KH-SEED-01",
    cropName: "Himsagar Mango",
    title: "Rajshahi Himsagar Mango, early harvest",
    operator: "mango",
    district: "Rajshahi",
    harvestInDays: 25,
    totalKg: 2000,
    pricePerKg: 120,
    minOrderKg: 5,
    deliveryCharge: 60,
    status: "open",
    description: "Early Himsagar from our own orchard near Rajshahi town. Bagged on the tree, no carbide ripening.",
    orders: [
      { buyer: "main", quantityKg: 100, cardType: "bKash" },
      { buyer: "second", quantityKg: 50, cardType: "VISA" },
    ],
  },
  {
    code: "KH-SEED-02",
    cropName: "Lychee",
    title: "Dinajpur Lychee, morning picked",
    operator: "mango",
    district: "Dinajpur",
    harvestInDays: 12,
    totalKg: 800,
    pricePerKg: 250,
    minOrderKg: 5,
    deliveryCharge: 80,
    status: "open",
    description: "Bombai lychee from Dinajpur orchards, picked before sunrise and packed the same day.",
    orders: [
      { buyer: "main", quantityKg: 20, cardType: "Nagad" },
      { buyer: "second", quantityKg: 30, cardType: "bKash" },
    ],
  },
  {
    code: "KH-SEED-03",
    cropName: "Chinigura Aromatic Rice",
    title: "Naogaon Chinigura Rice, new season",
    operator: "mango",
    district: "Naogaon",
    harvestInDays: 60,
    totalKg: 5000,
    pricePerKg: 95,
    minOrderKg: 10,
    deliveryCharge: 100,
    status: "open",
    description: "New-season Chinigura from Barind soils, sun-dried and milled to order.",
    orders: [{ buyer: "main", quantityKg: 100, cardType: "VISA" }],
  },
  {
    code: "KH-SEED-04",
    cropName: "Sundarbans Honey",
    title: "Sundarbans Kholisha Honey, raw",
    operator: "honey",
    district: "Satkhira",
    harvestInDays: 5,
    totalKg: 200,
    pricePerKg: 850,
    minOrderKg: 2,
    deliveryCharge: 120,
    status: "open",
    description: "Raw kholisha honey from forest collectors, tested and bottled without heating.",
    orders: [{ buyer: "second", quantityKg: 10, cardType: "bKash" }],
  },
  {
    code: "KH-SEED-05",
    cropName: "Hilsha Fish",
    title: "Padma Hilsha, river catch",
    operator: "honey",
    district: "Barishal",
    harvestInDays: 20,
    totalKg: 600,
    pricePerKg: 650,
    minOrderKg: 5,
    deliveryCharge: 150,
    status: "open",
    description: "Padma river hilsha from Barishal fishers, iced within an hour of catch.",
    orders: [{ buyer: "main", quantityKg: 10, cardType: "bKash" }],
  },
  {
    code: "KH-SEED-06",
    cropName: "Langra Mango",
    title: "Chapai Langra Mango, sold out batch",
    operator: "mango",
    district: "Chapai Nawabganj",
    harvestInDays: 40,
    totalKg: 600,
    pricePerKg: 110,
    minOrderKg: 5,
    deliveryCharge: 60,
    status: "open",
    description: "Langra mangoes that sold through pre-orders before harvest even started.",
    orders: [{ buyer: "main", quantityKg: 600, cardType: "VISA" }],
  },
  {
    code: "KH-SEED-07",
    cropName: "Himsagar Mango",
    title: "Rajshahi Himsagar Mango, dispatched",
    operator: "mango",
    district: "Rajshahi",
    harvestInDays: -3,
    totalKg: 1500,
    pricePerKg: 115,
    minOrderKg: 5,
    deliveryCharge: 60,
    status: "dispatched",
    description: "Himsagar already picked and on the truck to city buyers.",
    orders: [
      { buyer: "main", quantityKg: 80, cardType: "bKash" },
      { buyer: "second", quantityKg: 20, cardType: "Nagad" },
    ],
  },
  {
    code: "KH-SEED-08",
    cropName: "Chinigura Aromatic Rice",
    title: "Naogaon Chinigura Rice, delivered",
    operator: "mango",
    district: "Naogaon",
    harvestInDays: -20,
    totalKg: 3000,
    pricePerKg: 90,
    minOrderKg: 10,
    deliveryCharge: 100,
    status: "delivered",
    description: "Last season Chinigura, fully delivered to buyers in Dhaka and Chattogram.",
    orders: [
      { buyer: "main", quantityKg: 200, cardType: "bKash" },
      { buyer: "second", quantityKg: 100, cardType: "VISA" },
    ],
  },
  {
    code: "KH-SEED-09",
    cropName: "Lychee",
    title: "Dinajpur Lychee, cancelled after storm",
    operator: "mango",
    district: "Dinajpur",
    harvestInDays: 15,
    totalKg: 500,
    pricePerKg: 240,
    minOrderKg: 5,
    deliveryCharge: 80,
    status: "cancelled",
    description: "Cancelled after a storm damaged the orchard; paid orders are refund pending.",
    orders: [{ buyer: "main", quantityKg: 25, cardType: "bKash" }],
  },
  {
    code: "KH-SEED-10",
    cropName: "Malta Orange",
    title: "Sylhet Malta Orange, hill orchard",
    operator: "honey",
    district: "Sylhet",
    harvestInDays: 35,
    totalKg: 500,
    pricePerKg: 140,
    minOrderKg: 5,
    deliveryCharge: 70,
    status: "open",
    description: "Malta oranges from Sylhet hill orchards, big and sweet this season.",
    orders: [{ buyer: "second", quantityKg: 45, cardType: "Nagad" }],
  },
];

const ORDER_STATUS: Record<SeedBatch["status"], string> = {
  open: "confirmed",
  dispatched: "dispatched",
  delivered: "delivered",
  cancelled: "cancelled",
};

async function seed() {
  const uri = await resolveMongoUri(env.mongodbUri);
  await mongoose.connect(uri);

  await Payment.deleteMany({ tranId: /^KHSEED/ });
  await Order.deleteMany({ tranId: /^KHSEED/ });
  await Batch.deleteMany({ code: /^KH-SEED-/ });
  await Crop.deleteMany({ name: { $in: CROPS.map((c) => c.name) } });

  const crops = await Crop.insertMany(CROPS);
  const cropByName = new Map(crops.map((c) => [c.name, c]));

  let orderCount = 0;
  let paymentCount = 0;

  for (const [batchIndex, spec] of BATCHES.entries()) {
    const crop = cropByName.get(spec.cropName);
    if (!crop) throw new Error(`seed crop missing: ${spec.cropName}`);
    const operator = OPERATORS[spec.operator];
    const soldKg = spec.orders.reduce((sum, o) => sum + o.quantityKg, 0);
    const harvestDate = daysFromNow(spec.harvestInDays);

    const [batch] = await Batch.insertMany([
      {
        cropId: crop._id,
        cropName: crop.name,
        category: crop.category,
        title: spec.title,
        operatorEmail: operator.email,
        operatorName: operator.name,
        farmName: operator.farmName,
        code: spec.code,
        totalKg: spec.totalKg,
        availableKg: spec.totalKg - soldKg,
        pricePerKg: spec.pricePerKg,
        minOrderKg: spec.minOrderKg,
        deliveryCharge: spec.deliveryCharge,
        harvestDate,
        district: spec.district,
        image: crop.image,
        description: spec.description,
        status: spec.status,
      },
    ]);

    for (const [orderIndex, orderSpec] of spec.orders.entries()) {
      if (!batch) throw new Error("seed batch insert failed");
      const buyer = BUYERS[orderSpec.buyer];
      const tranId = `KHSEED${String(batchIndex + 1).padStart(2, "0")}${orderIndex + 1}`;
      const totalAmount =
        orderSpec.quantityKg * spec.pricePerKg + spec.deliveryCharge;
      const cancelled = spec.status === "cancelled";

      const [order] = await Order.insertMany([
        {
          batchId: batch._id,
          batchTitle: spec.title,
          cropName: crop.name,
          image: crop.image,
          harvestDate,
          operatorEmail: operator.email,
          farmName: operator.farmName,
          buyerEmail: buyer.email,
          buyerName: buyer.name,
          buyerPhone: buyer.phone,
          deliveryDistrict: buyer.deliveryDistrict,
          deliveryAddress: buyer.deliveryAddress,
          tranId,
          quantityKg: orderSpec.quantityKg,
          pricePerKg: spec.pricePerKg,
          deliveryCharge: spec.deliveryCharge,
          totalAmount,
          status: ORDER_STATUS[spec.status],
          paymentStatus: cancelled ? "refund_pending" : "paid",
        },
      ]);
      if (!order) throw new Error("seed order insert failed");
      orderCount += 1;

      await Payment.insertMany([
        {
          orderId: order._id,
          batchId: batch._id,
          buyerEmail: buyer.email,
          operatorEmail: operator.email,
          cropName: crop.name,
          cardType: orderSpec.cardType,
          tranId,
          valId: `SEED-VAL-${tranId}`,
          amount: totalAmount,
          currency: "BDT",
          status: "valid",
          paidAt: daysFromNow(spec.harvestInDays > 0 ? -2 : spec.harvestInDays - 2),
        },
      ]);
      paymentCount += 1;
    }
  }

  console.log(
    `Seed complete: ${crops.length} crops, ${BATCHES.length} batches, ${orderCount} orders, ${paymentCount} payments`,
  );
}

seed()
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
