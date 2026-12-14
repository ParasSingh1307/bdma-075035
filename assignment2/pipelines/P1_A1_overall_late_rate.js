// P1-A1 (run on orders_clean) - overall on-time performance
// Population: delivered orders with a delivery date, purchased
// Jan 2017 - Aug 2018. Late % = late orders / delivered orders.
[
  { $match: {
      delivery_ok: true,
      month: { $gte: "2017-01", $lte: "2018-08" } } },
  { $group: {
      _id: null,
      delivered_orders: { $sum: 1 },
      late_orders: { $sum: { $cond: ["$is_late", 1, 0] } },
      avg_days_to_deliver: { $avg: "$days_to_deliver" } } },
  { $project: {
      _id: 0, delivered_orders: 1, late_orders: 1,
      late_pct: { $round: [ { $multiply: [
        { $divide: ["$late_orders", "$delivered_orders"] },
        100 ] }, 2 ] },
      avg_days_to_deliver: { $round: ["$avg_days_to_deliver", 1] } } }
]
