[
  { $group: { _id: "$loanId", copies: { $sum: 1 } } },
  { $match: { copies: { $gt: 1 } } },
  { $count: "loanIds_stored_twice" }
]
