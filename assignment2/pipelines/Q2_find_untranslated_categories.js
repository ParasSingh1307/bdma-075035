// Q2 (run on products_raw) - categories with no English name
[
  { $match: { product_category_name: { $exists: true } } },
  { $lookup: {
      from: "category_names_raw",
      localField: "product_category_name",
      foreignField: "product_category_name",
      as: "t" } },
  { $match: { t: { $size: 0 } } },
  { $group: { _id: "$product_category_name", products: { $sum: 1 } } }
]
