[
  { $match: { status: "Returned" } },
  { $lookup: { from: "members_clean", localField: "memberId",
      foreignField: "memberId", as: "m" } },
  { $unwind: "$m" },
  { $group: { _id: "$m.membershipType",
      returned: { $sum: 1 },
      late: { $sum: { $cond: [
        { $gt: ["$returnDate", "$dueDate"] }, 1, 0] } } } },
  { $project: { returned: 1, late: 1,
      latePct: { $round: [{ $multiply: [100,
        { $divide: ["$late", "$returned"] }] }, 2] } } },
  { $sort: { latePct: -1 } }
]
