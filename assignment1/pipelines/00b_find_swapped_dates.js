[
  { $match: { loanDate: { $type: "date" },
              returnDate: { $exists: true } } },
  { $addFields: {
      swapped: { $lt: ["$returnDate", "$loanDate"] } } },
  { $match: { swapped: true } },
  { $count: "returned_before_loaned" }
]
