// R1 (run on items_clean) - totals behind P2-B1, all categories.
// Must equal the sum of the category rows (74 categories).
[
  { $match: {
      status: "delivered",
      month: { $gte: "2017-01", $lte: "2018-08" } } },
  { $group: {
      _id: null,
      categories: { $addToSet: "$category" },
      items: { $sum: 1 },
      revenue: { $sum: "$price" },
      freight: { $sum: "$freight" } } },
  { $project: {
      _id: 0, items: 1,
      categories: { $size: "$categories" },
      revenue: { $round: ["$revenue", 2] },
      freight: { $round: ["$freight", 2] } } }
]
