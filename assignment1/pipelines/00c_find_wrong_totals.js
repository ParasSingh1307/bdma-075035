[
  { $addFields: { wrong: { $ne: [
      "$fineTotalINR", { $sum: "$fines.amountINR" }] } } },
  { $match: { wrong: true } },
  { $count: "fine_total_not_equal_to_fines" }
]
