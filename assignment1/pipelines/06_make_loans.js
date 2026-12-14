[
  { $lookup: { from: "members_clean", localField: "member.email",
      foreignField: "email", as: "m" } },
  { $lookup: { from: "books_clean", localField: "book.title",
      foreignField: "title", as: "b" } },
  { $project: { _id: 0, loanId: 1,
      memberId: { $cond: [
        { $eq: ["$member.memberId", "M9999"] },
        { $max: "$m.memberId" }, "$member.memberId"] },
      bookId: { $cond: [
        { $in: ["$book.bookId", ["B9997", "B9998", "B9999"]] },
        { $max: "$b.bookId" }, "$book.bookId"] },
      loanDate: 1, dueDate: 1, returnDate: 1, renewals: 1,
      status: 1, branch: 1, ratings: 1, lost: 1,
      fines: 1, fineTotalINR: 1 } },
  { $sort: { loanId: 1 } },
  { $out: "loans_clean" }
]
