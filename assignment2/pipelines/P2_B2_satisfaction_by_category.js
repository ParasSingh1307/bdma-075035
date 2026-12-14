// P2-B2 (run on items_clean) - review score by category
// Unit = one order in one category (an order with 3 items of the
// same category counts once). Floor: >= 1000 reviewed orders.
[
  { $match: {
      status: "delivered",
      month: { $gte: "2017-01", $lte: "2018-08" },
      review_score: { $ne: null } } },
  { $group: {
      _id: { order: "$order_id", category: "$category" },
      score: { $first: "$review_score" },
      late: { $first: "$is_late" } } },
  { $group: {
      _id: "$_id.category",
      orders: { $sum: 1 },
      avg_score: { $avg: "$score" },
      low: { $sum: { $cond: [{ $lte: ["$score", 2] }, 1, 0] } },
      late: { $sum: { $cond: ["$late", 1, 0] } } } },
  { $match: { orders: { $gte: 1000 } } },
  { $project: {
      orders: 1, avg_score: { $round: ["$avg_score", 2] },
      low_pct: { $round: [ { $multiply: [
        { $divide: ["$low", "$orders"] }, 100 ] }, 1 ] },
      late_pct: { $round: [ { $multiply: [
        { $divide: ["$late", "$orders"] }, 100 ] }, 1 ] } } },
  { $sort: { avg_score: 1 } }
]
