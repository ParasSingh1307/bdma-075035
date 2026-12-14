// P2-B1 (run on items_clean) - top 10 categories by revenue
// Revenue = sum of item price in BRL (freight excluded).
// freight_pct = freight charged / revenue x 100.
[
  { $match: {
      status: "delivered",
      month: { $gte: "2017-01", $lte: "2018-08" } } },
  { $group: {
      _id: "$category",
      items: { $sum: 1 },
      orders: { $addToSet: "$order_id" },
      revenue: { $sum: "$price" },
      freight: { $sum: "$freight" } } },
  { $project: {
      items: 1,
      orders: { $size: "$orders" },
      revenue: { $round: ["$revenue", 0] },
      avg_price: { $round: [ { $divide: ["$revenue", "$items"] }, 2 ] },
      freight_pct: { $round: [ { $multiply: [
        { $divide: ["$freight", "$revenue"] }, 100 ] }, 1 ] } } },
  { $sort: { revenue: -1 } },
  { $limit: 10 }
]
