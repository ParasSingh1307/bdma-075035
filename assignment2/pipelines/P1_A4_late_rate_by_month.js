// P1-A4 (run on orders_clean) - late % by purchase month
[
  { $match: {
      delivery_ok: true,
      month: { $gte: "2017-01", $lte: "2018-08" } } },
  { $group: {
      _id: "$month",
      delivered_orders: { $sum: 1 },
      late_orders: { $sum: { $cond: ["$is_late", 1, 0] } } } },
  { $project: {
      delivered_orders: 1, late_orders: 1,
      late_pct: { $round: [ { $multiply: [
        { $divide: ["$late_orders", "$delivered_orders"] },
        100 ] }, 1 ] } } },
  { $sort: { _id: 1 } }
]
