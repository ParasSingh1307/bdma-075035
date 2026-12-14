// P1-A2 (run on orders_clean) - late % by customer state
// Volume floor: only states with >= 300 delivered orders are ranked
// (smaller states give unstable rates; see README).
[
  { $match: {
      delivery_ok: true,
      month: { $gte: "2017-01", $lte: "2018-08" } } },
  { $group: {
      _id: "$customer_state",
      delivered_orders: { $sum: 1 },
      late_orders: { $sum: { $cond: ["$is_late", 1, 0] } },
      avg_days_to_deliver: { $avg: "$days_to_deliver" } } },
  { $match: { delivered_orders: { $gte: 300 } } },
  { $project: {
      delivered_orders: 1, late_orders: 1,
      late_pct: { $round: [ { $multiply: [
        { $divide: ["$late_orders", "$delivered_orders"] },
        100 ] }, 2 ] },
      avg_days: { $round: ["$avg_days_to_deliver", 1] } } },
  { $sort: { late_pct: -1 } }
]
