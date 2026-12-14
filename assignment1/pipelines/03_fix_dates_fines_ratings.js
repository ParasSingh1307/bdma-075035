[
  { $addFields: {
      loanDate: { $dateFromString: { dateString: "$loanDate",
        format: "%d/%m/%Y", onError: "$loanDate" } },
      "book.publishedYear": { $toInt: "$book.publishedYear" },
      ratings: { $cond: [
        { $in: ["$ratings.book", [0, 6, 7, 8, 9, 10]] },
        { service: "$ratings.service" }, "$ratings"] },
      fines: { $cond: [
        { $lt: [{ $sum: "$fines.amountINR" }, 0] },
        [{ type: "late", daysLate: { $sum: "$fines.daysLate" },
           amountINR: { $multiply: [-1,
             { $sum: "$fines.amountINR" }] } }],
        "$fines"] } } },
  { $addFields: {
      status: { $ifNull: ["$status", { $cond: [
        { $gt: ["$returnDate", null] }, "Returned", "Active"] }] },
      fineTotalINR: { $sum: "$fines.amountINR" },
      swapped: { $and: [
        { $gt: ["$returnDate", null] },
        { $lt: ["$returnDate", "$loanDate"] }] } } },
  { $addFields: {
      loanDate: { $cond: ["$swapped", "$returnDate", "$loanDate"] },
      returnDate: { $cond: ["$swapped", "$loanDate", "$returnDate"] } } },
  { $project: { swapped: 0 } },
  { $out: "loans_step3" }
]
