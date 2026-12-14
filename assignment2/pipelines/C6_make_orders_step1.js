// C6 - orders_raw -> orders_step1
// Text timestamps -> real dates; flag which orders count as delivered.
// Blank cells were not imported, so missing dates become null.
[
  { $addFields: {
      purchased: { $dateFromString: {
        dateString: "$order_purchase_timestamp", onNull: null } },
      carrier: { $dateFromString: {
        dateString: "$order_delivered_carrier_date", onNull: null } },
      delivered: { $dateFromString: {
        dateString: "$order_delivered_customer_date", onNull: null } },
      estimated: { $dateFromString: {
        dateString: "$order_estimated_delivery_date", onNull: null } }
  } },
  { $addFields: {
      delivery_ok: { $and: [
        { $eq: ["$order_status", "delivered"] },
        { $ne: ["$delivered", null] } ] },
      carrier_before_purchase: { $cond: [
        { $eq: ["$carrier", null] }, false,
        { $lt: ["$carrier", "$purchased"] } ] },
      month: { $dateToString: {
        format: "%Y-%m", date: "$purchased" } } } },
  { $out: "orders_step1" }
]
