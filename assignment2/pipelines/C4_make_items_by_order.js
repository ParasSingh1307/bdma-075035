// C4 - items_raw -> items_by_order (order totals from line items)
// price = goods value in BRL, freight_value = shipping in BRL.
[
  { $group: {
      _id: "$order_id",
      items: { $sum: 1 },
      goods_value: { $sum: "$price" },
      freight_value: { $sum: "$freight_value" } } },
  { $out: "items_by_order" }
]
