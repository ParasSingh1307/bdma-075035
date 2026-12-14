// C7 - orders_step1 -> orders_clean
// Late = delivered on a later calendar day than the estimated date.
// Adds customer state, the order's review score and item totals.
[
  { $lookup: { from: "customers_clean", localField: "customer_id",
      foreignField: "_id", as: "c" } },
  { $unwind: "$c" },
  { $lookup: { from: "reviews_clean", localField: "order_id",
      foreignField: "_id", as: "r" } },
  { $unwind: { path: "$r", preserveNullAndEmptyArrays: true } },
  { $lookup: { from: "items_by_order", localField: "order_id",
      foreignField: "_id", as: "i" } },
  { $unwind: { path: "$i", preserveNullAndEmptyArrays: true } },
  { $project: {
      _id: "$order_id", customer_id: 1,
      customer_state: "$c.state", status: "$order_status",
      purchased: 1, delivered: 1, estimated: 1, month: 1,
      delivery_ok: 1, carrier_before_purchase: 1,
      items: { $ifNull: ["$i.items", 0] },
      review_score: { $ifNull: ["$r.review_score", null] },
      is_late: { $cond: [ "$delivery_ok",
        { $gt: [
          { $substr: ["$order_delivered_customer_date", 0, 10] },
          { $substr: ["$order_estimated_delivery_date", 0, 10] } ] },
        null ] },
      days_to_deliver: { $cond: [ "$delivery_ok",
        { $round: [ { $divide: [
          { $subtract: ["$delivered", "$purchased"] },
          86400000 ] }, 1 ] },
        null ] } } },
  { $out: "orders_clean" }
]
