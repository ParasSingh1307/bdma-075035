[
  { $group: { _id: {
      loanId: "$loanId", loanDate: "$loanDate",
      dueDate: "$dueDate", returnDate: "$returnDate",
      renewals: "$renewals", status: "$status",
      member: "$member", book: "$book", branch: "$branch",
      ratings: "$ratings", lost: "$lost",
      fines: "$fines", fineTotalINR: "$fineTotalINR" } } },
  { $project: { _id: 0,
      loanId: "$_id.loanId", loanDate: "$_id.loanDate",
      dueDate: "$_id.dueDate", returnDate: "$_id.returnDate",
      renewals: "$_id.renewals", status: "$_id.status",
      member: "$_id.member", book: "$_id.book",
      branch: "$_id.branch", ratings: "$_id.ratings",
      lost: "$_id.lost", fines: "$_id.fines",
      fineTotalINR: "$_id.fineTotalINR" } },
  { $sort: { loanId: 1 } },
  { $out: "loans_step1" }
]
