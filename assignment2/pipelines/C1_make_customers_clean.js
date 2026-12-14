// C1 - customers_raw -> customers_clean
// One document per customer_id; customer_id becomes _id so later
// $lookup stages match on the indexed _id field. Zip kept as text.
[
  { $project: {
      _id: "$customer_id",
      customer_unique_id: 1,
      zip_prefix: "$customer_zip_code_prefix",
      city: "$customer_city",
      state: "$customer_state" } },
  { $out: "customers_clean" }
]
