// C5 - payments_raw -> payments_by_order (total paid per order)
[
  { $group: {
      _id: "$order_id",
      payments: { $sum: 1 },
      paid: { $sum: "$payment_value" } } },
  { $out: "payments_by_order" }
]
