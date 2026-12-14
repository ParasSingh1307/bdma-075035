[
  { $group: { _id: "$status", loans: { $sum: 1 } } },
  { $sort: { loans: -1 } }
]
