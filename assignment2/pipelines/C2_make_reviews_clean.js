// C2 - reviews_raw -> reviews_clean (one review per order)
// 547 orders have more than one review row. Keep the most recently
// answered row; if two rows tie on time, keep the lower score.
// (No $sort: Atlas free tier limits in-memory sorts to 32 MB.)
[
  { $group: {
      _id: "$order_id",
      latest: { $max: "$review_answer_timestamp" },
      reviews_found: { $sum: 1 },
      rows: { $push: {
        answered: "$review_answer_timestamp",
        score: "$review_score", review_id: "$review_id" } } } },
  { $unwind: "$rows" },
  { $addFields: { keep: { $eq: ["$rows.answered", "$latest"] } } },
  { $match: { keep: true } },
  { $group: {
      _id: "$_id",
      review_score: { $min: "$rows.score" },
      review_id: { $first: "$rows.review_id" },
      reviews_found: { $first: "$reviews_found" } } },
  { $out: "reviews_clean" }
]
