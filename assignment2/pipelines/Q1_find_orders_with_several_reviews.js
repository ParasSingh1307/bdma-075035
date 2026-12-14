// Q1 (run on reviews_raw) - quality check: orders with >1 review row
[
  { $group: { _id: "$order_id", review_rows: { $sum: 1 } } },
  { $match: { review_rows: { $gt: 1 } } },
  { $sort: { review_rows: -1 } }
]
