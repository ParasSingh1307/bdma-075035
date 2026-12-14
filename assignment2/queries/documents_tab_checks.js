// Documents tab filters used for the quality checks (Assignment 2).
// Type each filter into the Filter box of the named collection and press Find.
// The count Compass shows ("1 - 25 of N") is the result.

// orders_raw - "delivered" but no delivery date                     -> 8      (screenshot 10)
{ order_status: "delivered", order_delivered_customer_date: { $exists: false } }

// orders_raw - not delivered but has a delivery date                 -> 6      (screenshot 11)
{ order_status: { $ne: "delivered" }, order_delivered_customer_date: { $exists: true } }

// orders_raw - no approval time                                      -> 160    (screenshot 12)
{ order_approved_at: { $exists: false } }

// orders_raw - bought outside Jan 2017 - Aug 2018                    -> 349    (screenshot 13)
{ $or: [ { order_purchase_timestamp: { $lt: "2017-01" } }, { order_purchase_timestamp: { $gte: "2018-09" } } ] }

// orders_raw - ids stored as text after fixing the import types      -> 99441  (screenshot 14)
{ order_id: { $type: "string" }, customer_id: { $type: "string" } }

// products_raw - no category                                         -> 610    (screenshot 15)
{ product_category_name: { $exists: false } }

// payments_raw - undefined type or zero value                        -> 9      (screenshot 16)
{ $or: [ { payment_type: "not_defined" }, { payment_value: 0 } ] }

// items_raw - zero price or zero freight                             -> 383    (screenshot 17)
{ $or: [ { price: { $lte: 0 } }, { freight_value: { $lte: 0 } } ] }

// reviews_raw - score outside 1-5                                    -> 0      (screenshot 18)
{ review_score: { $nin: [1, 2, 3, 4, 5] } }

// sellers_raw - city with "/", digits or "@"                         -> 17     (screenshot 19)
{ seller_city: { $regex: "[/0-9@]" } }

// orders_step1 - carrier pick-up logged before the purchase          -> 166    (screenshot 29)
{ carrier_before_purchase: true }

// After cleaning, on orders_clean
{ items: 0 }                                                          // -> 775   (screenshot 33)
{ delivery_ok: true }                                                 // -> 96470 (screenshot 34)
{ delivery_ok: true, $or: [ { is_late: null }, { days_to_deliver: null },
  { customer_state: null }, { month: null } ] }                       // -> 0     (screenshot 35)
