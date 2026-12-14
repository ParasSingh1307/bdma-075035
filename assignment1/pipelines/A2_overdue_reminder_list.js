[
  { $match: { status: "Overdue" } },
  { $sort: { dueDate: 1, loanId: 1 } },
  { $limit: 5 },
  { $lookup: { from: "members_clean", localField: "memberId",
      foreignField: "memberId", as: "m" } },
  { $unwind: "$m" },
  { $lookup: { from: "books_clean", localField: "bookId",
      foreignField: "bookId", as: "b" } },
  { $unwind: "$b" },
  { $project: { _id: 0, loanId: 1, dueDate: 1,
      member: "$m.name", email: "$m.email", title: "$b.title" } }
]
