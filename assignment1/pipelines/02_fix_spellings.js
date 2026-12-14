[
  { $addFields: {
    status:
      { $cond: [{ $in: ["$status", ["returned", "RETURNED "]] }, "Returned",
      { $cond: [{ $in: ["$status", ["active", "ACTIVE "]] }, "Active",
      { $cond: [{ $in: ["$status", ["overdue", "OVERDUE "]] }, "Overdue",
        "$status"] }] }] },
    "member.membershipType":
      { $cond: [{ $eq: ["$member.membershipType", "adult"] }, "Adult",
      { $cond: [{ $eq: ["$member.membershipType", "senior"] }, "Senior",
      { $cond: [{ $eq: ["$member.membershipType", "student"] }, "Student",
        "$member.membershipType"] }] }] },
    "book.genre":
      { $cond: [{ $in: ["$book.genre",
          ["mystery", "MYSTERY ", "Mistery"]] }, "Mystery",
      { $cond: [{ $in: ["$book.genre",
          ["Sci-Fi", "sci fi", "science fiction"]] }, "Science Fiction",
        "$book.genre"] }] },
    "branch.issuedAt":
      { $cond: [{ $in: ["$branch.issuedAt",
          ["delhi connaught", " Delhi Connaught"]] }, "Delhi Connaught",
      { $cond: [{ $in: ["$branch.issuedAt",
          ["faridabad nit", " Faridabad NIT"]] }, "Faridabad NIT",
      { $cond: [{ $in: ["$branch.issuedAt",
          ["gurugram central", " Gurugram Central"]] }, "Gurugram Central",
      { $cond: [{ $in: ["$branch.issuedAt",
          ["noida sector 18", " Noida Sector 18"]] }, "Noida Sector 18",
        "$branch.issuedAt"] }] }] }] }
  } },
  { $out: "loans_step2" }
]
