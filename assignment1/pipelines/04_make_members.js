[
  { $match: { "member.memberId": { $ne: "M9999" } } },
  { $group: { _id: "$member.memberId",
      name: { $first: "$member.name" },
      email: { $max: "$member.email" },
      joinDate: { $first: "$member.joinDate" },
      membershipType: { $first: "$member.membershipType" },
      city: { $first: "$member.city" } } },
  { $sort: { _id: 1 } },
  { $project: { _id: 0, memberId: "$_id", name: 1,
      email: { $cond: [{ $gt: ["$email", ""] }, "$email", null] },
      joinDate: 1, membershipType: 1, city: 1 } },
  { $out: "members_clean" }
]
