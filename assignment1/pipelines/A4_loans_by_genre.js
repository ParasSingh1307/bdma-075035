[
  { $lookup: { from: "books_clean", localField: "bookId",
      foreignField: "bookId", as: "b" } },
  { $unwind: "$b" },
  { $group: { _id: "$b.genre", loans: { $sum: 1 } } },
  { $sort: { loans: -1 } }
]
