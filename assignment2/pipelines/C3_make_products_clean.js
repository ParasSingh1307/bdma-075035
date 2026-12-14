// C3 - products_raw -> products_clean
// Adds the English category name. 610 products have no category
// ("unknown"); 2 categories are missing from the translation table.
[
  { $lookup: {
      from: "category_names_raw",
      localField: "product_category_name",
      foreignField: "product_category_name",
      as: "t" } },
  { $unwind: { path: "$t", preserveNullAndEmptyArrays: true } },
  { $project: {
      _id: "$product_id",
      category_pt: { $ifNull: ["$product_category_name", "unknown"] },
      category: { $ifNull: [
        "$t.product_category_name_english",
        { $ifNull: ["$product_category_name", "unknown"] } ] },
      weight_g: "$product_weight_g" } },
  { $addFields: {
      category: { $cond: [
        { $eq: ["$category",
          "portateis_cozinha_e_preparadores_de_alimentos"] },
        "portable_kitchen_food_preparers",
        "$category" ] } } },
  { $out: "products_clean" }
]
