{ $or: [
  { loanDate: { $type: "string" } },
  { status: { $nin: ["Active", "Returned", "Overdue", "Lost"] } },
  { "branch.issuedAt": { $regex: "^ |^[a-z]" } },
  { "fines.amountINR": { $lt: 0 } },
  { "ratings.book": { $lt: 1 } }, { "ratings.book": { $gt: 5 } },
  { memberId: "M9999" }, { bookId: { $in: ["B9997", "B9998", "B9999"] } }
] }
