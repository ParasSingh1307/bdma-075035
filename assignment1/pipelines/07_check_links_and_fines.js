[
  { $lookup: { from: "members_clean", localField: "memberId",
      foreignField: "memberId", as: "m" } },
  { $lookup: { from: "books_clean", localField: "bookId",
      foreignField: "bookId", as: "b" } },
  { $group: { _id: null,
      loans: { $sum: 1 },
      with_one_member: { $sum: { $cond: [
        { $eq: [{ $size: "$m" }, 1] }, 1, 0] } },
      with_one_book: { $sum: { $cond: [
        { $eq: [{ $size: "$b" }, 1] }, 1, 0] } },
      fine_total_correct: { $sum: { $cond: [
        { $eq: ["$fineTotalINR", { $sum: "$fines.amountINR" }] },
        1, 0] } } } }
]
