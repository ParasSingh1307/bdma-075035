[
  { $group: {
      _id: { renewals: "$renewals",
             days_allowed: { $divide: [
               { $subtract: ["$dueDate", "$loanDate"] }, 86400000] } },
      loans: { $sum: 1 } } },
  { $project: { _id: 0, renewals: "$_id.renewals",
      days_allowed: "$_id.days_allowed", loans: 1 } },
  { $sort: { renewals: 1 } }
]
