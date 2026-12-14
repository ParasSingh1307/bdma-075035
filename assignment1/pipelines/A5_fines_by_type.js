[
  { $unwind: "$fines" },
  { $group: { _id: "$fines.type",
      fines: { $sum: 1 },
      amountINR: { $sum: "$fines.amountINR" } } },
  { $sort: { amountINR: -1 } }
]
