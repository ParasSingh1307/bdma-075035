// P1-A3 (run on orders_clean) - review scores, late vs on time
// Only delivered orders in the period that have a review.
// low = 1 or 2 stars; five = 5 stars.
[
  { $match: {
      delivery_ok: true,
      month: { $gte: "2017-01", $lte: "2018-08" },
      review_score: { $ne: null } } },
  { $group: {
      _id: "$is_late",
      reviewed_orders: { $sum: 1 },
      avg_score: { $avg: "$review_score" },
      low: { $sum: { $cond: [
        { $lte: ["$review_score", 2] }, 1, 0 ] } },
      five: { $sum: { $cond: [
        { $eq: ["$review_score", 5] }, 1, 0 ] } } } },
  { $project: {
      reviewed_orders: 1,
      avg_score: { $round: ["$avg_score", 2] },
      low_pct: { $round: [ { $multiply: [
        { $divide: ["$low", "$reviewed_orders"] }, 100 ] }, 2 ] },
      five_star_pct: { $round: [ { $multiply: [
        { $divide: ["$five", "$reviewed_orders"] }, 100 ] }, 2 ] } } }
]
