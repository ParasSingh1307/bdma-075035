// C8 - items_raw -> items_clean (one document per order line)
// Adds English category from products_clean and order facts
// (status, month, lateness, review) from orders_clean.
[
  { $lookup: { from: "products_clean", localField: "product_id",
      foreignField: "_id", as: "p" } },
  { $unwind: "$p" },
  { $lookup: { from: "orders_clean", localField: "order_id",
      foreignField: "_id", as: "o" } },
  { $unwind: "$o" },
  { $project: {
      _id: 0,
      order_id: 1, item_no: "$order_item_id",
      product_id: 1, seller_id: 1,
      category: "$p.category",
      price: 1, freight: "$freight_value",
      status: "$o.status", month: "$o.month",
      delivery_ok: "$o.delivery_ok", is_late: "$o.is_late",
      review_score: "$o.review_score" } },
  { $out: "items_clean" }
]
