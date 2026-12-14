// R2 (run on items_by_order) - does what customers paid match
// goods + freight? Lists orders that differ by more than R$1.
[
  { $lookup: { from: "payments_by_order", localField: "_id",
      foreignField: "_id", as: "p" } },
  { $unwind: { path: "$p", preserveNullAndEmptyArrays: true } },
  { $addFields: {
      paid: { $ifNull: ["$p.paid", 0] },
      billed: { $sum: ["$goods_value", "$freight_value"] } } },
  { $addFields: {
      diff: { $round: [ { $subtract: ["$paid", "$billed"] }, 2 ] } } },
  { $match: { $or: [
      { diff: { $gt: 1 } }, { diff: { $lt: -1 } } ] } },
  { $project: { items: 1, billed: 1, paid: 1, diff: 1 } },
  { $sort: { diff: 1 } }
]
