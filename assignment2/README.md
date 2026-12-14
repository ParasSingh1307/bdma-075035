# Assignment 2 – Two Business Problems, Analysed With Queries

Paras Singh · Roll no. 075035 · Big Data Management & Analytics

For this assignment I used a real e-commerce dataset from Brazil (Olist) and looked at two questions:

1. **Late deliveries.** Where do orders arrive after the date we promised the customer, and how much does that hurt our reviews?
2. **Product categories.** Which categories bring in the money, how much of the price goes on freight, and which big categories have the unhappiest customers?



## 1. The dataset

**Source:** *Brazilian E-Commerce Public Dataset by Olist*, on Kaggle: <https://www.kaggle.com/datasets/olistbr/brazilian-ecommerce>

**Licence:** CC BY-NC-SA 4.0 (as listed on the Kaggle page). It can be used for non-commercial work like coursework, with credit to Olist.

**What it is:** real orders from the Olist marketplace. Olist lets small shops sell on the big Brazilian marketplaces, so one order can contain items from several sellers. Customers and sellers are anonymised (their ids are hashes), and any shop names in the review text were replaced by names from *Game of Thrones*. Money is in Brazilian reais (R$).

**Period:** orders placed between 4 Sep 2016 and 17 Oct 2018. I only analysed **Jan 2017 to Aug 2018**, because the months before and after are nearly empty (check 4 below).

**Files:** the download has 9 CSV files. I imported 8 of them. I left out `olist_geolocation_dataset.csv`, which is a million rows of zip-code coordinates: neither question needs it, and it would have used up most of the free Atlas storage. CSV files are not in submission files


### Collections and how they connect

Each CSV became one `_raw` collection:

| Collection | Rows | One document is… | Key |
| --- | ---: | --- | --- |
| `orders_raw` | 99,441 | an order | `order_id` |
| `items_raw` | 112,650 | one line of an order (item 1, item 2, …) | `order_id` + `order_item_id` |
| `payments_raw` | 103,886 | one payment for an order (an order can be paid in parts) | `order_id` + `payment_sequential` |
| `reviews_raw` | 99,224 | a customer's review of an order | `review_id` |
| `customers_raw` | 99,441 | the customer of one order (`customer_unique_id` is the actual person) | `customer_id` |
| `products_raw` | 32,951 | a product | `product_id` |
| `sellers_raw` | 3,095 | a seller | `seller_id` |
| `category_names_raw` | 71 | a category name in Portuguese and English | `product_category_name` |

```mermaid
erDiagram
    customers ||--|| orders : "customer_id"
    orders ||--|{ items : "order_id"
    orders ||--|{ payments : "order_id"
    orders ||--o{ reviews : "order_id"
    products ||--o{ items : "product_id"
    sellers ||--o{ items : "seller_id"
    category_names ||--o{ products : "product_category_name"
```

All the links work: no item points to an order, product or seller that doesn't exist, and no order points to a missing customer. I checked this when I first went through the CSVs, and the joins in C7 and C8 confirm it, since they don't lose a single row.

**How I modelled it.** I left the raw collections as they are, linked by ids. For the analysis I built two wider collections where I copied in the fields each question needs:

- `orders_clean`: one document per order, with the customer's state and the order's review score copied in.
- `items_clean`: one document per order line, with the English category name and the order's status, month, lateness and review copied in.

Copying is fine here because none of these facts change once an order has been delivered. The big advantage is that every analysis query reads just one collection and needs no `$lookup`.

### Data dictionary (fields used in the analysis)

**orders_clean** – 99,441 documents, `_id` is the `order_id`

| Field | Type | Meaning | Can it be missing? |
| --- | --- | --- | --- |
| `customer_state` | string | the customer's state, two letters (27 states) | No |
| `status` | string | delivered, shipped, canceled, unavailable, invoiced, processing, created, approved | No |
| `purchased` | date (UTC) | when the order was placed | No |
| `delivered` | date | when the customer got it | Yes, `null` if not delivered |
| `estimated` | date | delivery date promised at purchase (always midnight) | No |
| `month` | string, `YYYY-MM` | purchase month, used to filter the period | No |
| `delivery_ok` | boolean | `true` only if status is delivered *and* there's a delivery date | No |
| `is_late` | boolean | delivered on a later calendar day than promised | `null` when `delivery_ok` is false |
| `days_to_deliver` | number, days | `delivered` minus `purchased`, 1 decimal | `null` when `delivery_ok` is false |
| `review_score` | int, 1–5 | the order's review (the latest one, see check 6) | `null` for the 768 orders with no review |
| `items` | int | number of lines in the order | 0 for the 775 orders with no lines |
| `carrier_before_purchase` | boolean | carrier pick-up time is before the purchase time (a data error, see check 13) | No |

**items_clean** – 112,650 documents

| Field | Type | Meaning |
| --- | --- | --- |
| `order_id`, `product_id`, `seller_id` | string | links to the order, product and seller |
| `category` | string | English category name; `unknown` if the product has no category |
| `price` | number, R$ | price the customer paid for the item, without freight |
| `freight` | number, R$ | freight charged for this line |
| `status`, `month`, `delivery_ok`, `is_late`, `review_score` | | copied from `orders_clean` |

## 2. Getting the data in and checking it

### Import

I imported each CSV with Add Data → Import JSON or CSV, with "Ignore empty strings" ticked so blank cells simply become missing fields. Compass guesses a type for every column, and it got three wrong. I fixed them in the import dialog before clicking Import:

| What Compass wanted to do | Why it's a problem | What I did | Screenshot |
| --- | --- | --- | --- |
| ID columns set to "Mixed": 1,656 order ids would become UUID binary values and the rest text | joins on `order_id` would quietly miss those orders | set every `*_id` column to String | 01 |
| zip-code prefix set to Int32 | `09790` would turn into `9790` | set zip columns to String | 06 |
| `seller_city` and the review title/message set to "Mixed" | some values look like numbers (one city is literally `04482255`) | set to String | – |

The row counts after import match the CSVs for all eight files (screenshots 02–09), and the filter in screenshot 14 shows that all 99,441 order and customer ids are stored as text.

### Quality checks

The filters are in [queries/documents_tab_checks.js](queries/documents_tab_checks.js). The two checks that need grouping are pipelines `Q1` and `Q2` in [pipelines/](pipelines/).

| # | What I checked | Query (collection) | Found | What I did | Screenshot |
| --- | --- | --- | ---: | --- | --- |
| 1 | "delivered" but no delivery date | `{ order_status: "delivered", order_delivered_customer_date: { $exists: false } }` (orders_raw) | 8 | left out of the delivery analysis (`delivery_ok` = false) | 10 |
| 2 | not delivered but has a delivery date | `{ order_status: { $ne: "delivered" }, order_delivered_customer_date: { $exists: true } }` | 6 | all six are canceled; I trusted the status and left them out | 11 |
| 3 | no approval time | `{ order_approved_at: { $exists: false } }` | 160 | not needed for either question, kept | 12 |
| 4 | orders outside a full period | purchase `< "2017-01"` or `>= "2018-09"` | 349 | 2016 has only 329 orders (none at all in Nov 2016) and Sep–Oct 2018 has 20 (19 canceled, 1 shipped, none delivered), so I used Jan 2017–Aug 2018 | 13 |
| 5 | dates saved as text | every document | all | converted to real dates with `$dateFromString` in C6 | 28 |
| 6 | more than one review for an order | `Q1`: group reviews_raw by `order_id`, keep groups with more than 1 | 547 orders | kept the most recently answered review (there are no ties) | 20, 21 |
| 7 | review score not 1–5 | `{ review_score: { $nin: [1,2,3,4,5] } }` | 0 | nothing to fix | 18 |
| 8 | product with no category | `{ product_category_name: { $exists: false } }` (products_raw) | 610 | labelled `unknown` and kept, so the revenue totals still add up | 15 |
| 9 | category missing from the translation table | `Q2`: `$lookup` into category_names_raw, keep the ones with no match | 2 categories, 13 products | kept `pc_gamer` as it is; translated `portateis_cozinha_e_preparadores_de_alimentos` myself as `portable_kitchen_food_preparers` | 22 |
| 10 | zero or undefined payments | `{ $or: [ { payment_type: "not_defined" }, { payment_value: 0 } ] }` | 9 | zero-value vouchers, they don't affect any total | 16 |
| 11 | zero price or zero freight | `{ $or: [ { price: { $lte: 0 } }, { freight_value: { $lte: 0 } } ] }` | 383 | all are free shipping, no zero prices; they're real, so kept | 17 |
| 12 | messy seller city names | `{ seller_city: { $regex: "[/0-9@]" } }` | 17 | e.g. `sao paulo / sao paulo`, an email address, a zip code. Seller city isn't used in my questions, so I just noted it | 19 |
| 13 | carrier picked up the parcel before it was bought | `{ carrier_before_purchase: true }` (orders_step1) | 166 | impossible, probably a time-zone or typing error. Lateness uses the customer delivery date, not this one, so I flagged these and kept them | 29 |
| 14 | orders with no items | `{ items: 0 }` (orders_clean) | 775 | 603 unavailable, 164 canceled, 8 other. They drop out of the item-based analysis on their own | 33 |

On duplicates: there are no repeated `order_id`s, no repeated (`order_id`, `order_item_id`) pairs and no fully identical review rows. The only duplication is in reviews (check 6): 789 review ids are reused on more than one row (814 extra rows), and 547 orders have more than one review.

### Cleaning pipelines

All in the Aggregations tab in text mode, each saving its result with `$out`:

| Step | Runs on | Writes | What it does | Screenshot |
| --- | --- | --- | --- | --- |
| [C1](pipelines/C1_make_customers_clean.js) | customers_raw | customers_clean | makes `customer_id` the `_id` (so later lookups can use the index) and renames fields | 23 |
| [C2](pipelines/C2_make_reviews_clean.js) | reviews_raw | reviews_clean | one review per order: group the rows, unwind, keep the row answered last, group again | 24 |
| [C3](pipelines/C3_make_products_clean.js) | products_raw | products_clean | looks up the English category name, uses `unknown` when there is none, translates the missing category with `$cond` | 25 |
| [C4](pipelines/C4_make_items_by_order.js) | items_raw | items_by_order | number of items, goods value and freight per order (used in C7 and R2) | 26 |
| [C5](pipelines/C5_make_payments_by_order.js) | payments_raw | payments_by_order | total paid per order (used in R2) | 27 |
| [C6](pipelines/C6_make_orders_step1.js) | orders_raw | orders_step1 | turns text into dates with `$dateFromString`, adds `delivery_ok`, `carrier_before_purchase` and `month` | 28 |
| [C7](pipelines/C7_make_orders_clean.js) | orders_step1 | orders_clean | looks up the customer's state, the review and the item count, and works out `is_late` and `days_to_deliver` | 30 |
| [C8](pipelines/C8_make_items_clean.js) | items_raw | items_clean | looks up the category and the order details; one document per order line | 31 |

C2 didn't work the first time. I had sorted all 99,224 reviews before grouping them, and the free Atlas tier only allows 32 MB for a sort, so it failed (screenshot 24b). The version I kept finds the latest answer time with `$max` inside `$group`, so it doesn't need a sort.

### Checks after cleaning

| Check | Should be | Got | Screenshot |
| --- | ---: | ---: | --- |
| documents in `orders_clean` (one per raw order) | 99,441 | 99,441 | 32 |
| documents in `items_clean` (nothing lost in the joins) | 112,650 | 112,650 | 37 |
| documents in `reviews_clean` (orders with at least one review) | 99,441 − 768 | 98,673 | 36 |
| documents in `items_by_order` (orders with at least one item) | 99,441 − 775 | 98,666 | – |
| usable delivered orders `{ delivery_ok: true }` | 96,478 delivered − 8 with no date | 96,470 | 34 |
| usable delivered orders missing the late flag, delivery time, state or month | 0 | 0 | 35 |

## 3. Problem 1 – Late deliveries

| | |
| --- | --- |
| Stakeholder | Olist's head of logistics |
| Decision | where to push carriers harder or set more realistic delivery promises, and when to add capacity |
| Population | delivered orders that have a delivery date (`delivery_ok: true`) |
| Period | orders placed Jan 2017 – Aug 2018 |
| Metric | **late rate** = orders delivered on a later calendar day than promised ÷ delivered orders × 100. I also look at average days from order to delivery, and at review scores. |
| Fields needed | `delivery_ok`, `is_late`, `month`, `customer_state`, `days_to_deliver`, `review_score` (all in `orders_clean`) |

### A1 – Overall late rate ([P1_A1](pipelines/P1_A1_overall_late_rate.js), screenshot 45)

The pipeline is `$match` → `$group` → `$project`. The `$match` comes first so that only the orders I care about get counted. `$group` with `_id: null` puts them all in one bucket and counts total and late orders. The percentage is worked out at the end in `$project`, because it needs both counts.

| Delivered orders | Late orders | Late rate | Avg days to deliver |
| ---: | ---: | ---: | ---: |
| 96,203 | 6,531 | **6.79%** | 12.5 |

Why I compare calendar days: the promised date is always stored as midnight. If I compared full timestamps, a parcel delivered at 3 pm on the promised day would count as late (that rule gives 7,822 late orders instead of 6,531). If a customer is told "the 18th" and gets it on the 18th, that's on time.

### A2 – Late rate by state ([P1_A2](pipelines/P1_A2_late_rate_by_state.js), screenshots 46–49)

```js
[
  { $match: { delivery_ok: true,
      month: { $gte: "2017-01", $lte: "2018-08" } } },
  { $group: { _id: "$customer_state",
      delivered_orders: { $sum: 1 },
      late_orders: { $sum: { $cond: ["$is_late", 1, 0] } },
      avg_days_to_deliver: { $avg: "$days_to_deliver" } } },
  { $match: { delivered_orders: { $gte: 300 } } },
  { $project: { delivered_orders: 1, late_orders: 1,
      late_pct: { $round: [ { $multiply: [
        { $divide: ["$late_orders", "$delivered_orders"] }, 100 ] }, 2 ] },
      avg_days: { $round: ["$avg_days_to_deliver", 1] } } },
  { $sort: { late_pct: -1 } }
]
```

There are two `$match` stages. The second one is the volume floor, and it has to come after `$group` because the number of orders per state only exists once the grouping is done. The sort is last, when only 21 small documents are left.

| State | Delivered | Late | Late % | Avg days |
| --- | ---: | ---: | ---: | ---: |
| AL | 396 | 85 | **21.46** | 24.5 |
| MA | 713 | 125 | **17.53** | 21.5 |
| SE | 332 | 51 | **15.36** | 21.4 |
| PI | 475 | 66 | 13.89 | 19.4 |
| CE | 1,273 | 176 | 13.83 | 21.2 |
| BA | 3,253 | 396 | 12.17 | 19.3 |
| RJ | 12,310 | 1,495 | 12.14 | 15.3 |
| PA | 942 | 106 | 11.25 | 23.8 |
| ES | 1,992 | 214 | 10.74 | 15.8 |
| PB | 516 | 54 | 10.47 | 20.4 |
| MS | 701 | 68 | 9.70 | 15.6 |
| PE | 1,587 | 153 | 9.64 | 18.4 |
| RN | 470 | 44 | 9.36 | 19.2 |
| SC | 3,537 | 291 | 8.23 | 14.9 |
| GO | 1,950 | 128 | 6.56 | 15.6 |
| RS | 5,327 | 325 | 6.10 | 15.3 |
| MT | 885 | 53 | 5.99 | 18.1 |
| DF | 2,074 | 118 | 5.69 | 12.9 |
| MG | 11,319 | 519 | 4.59 | 12.0 |
| SP | 40,399 | 1,817 | 4.50 | 8.7 |
| PR | 4,903 | 199 | 4.06 | 12.0 |

**Why a floor of 300 orders.** With 300 orders and a late rate around 10%, the 95% margin of error is roughly ±3.4 points (1.96 × √(0.1 × 0.9 / 300)). The gaps I'm acting on, like AL at 21% against SP at 4.5%, are a lot bigger than that. Below 300 the rates get jumpy: Roraima has only 40 orders, so a single late parcel moves its rate by 2.5 points. The floor leaves out 6 states with 849 orders between them (TO 274, RO 243, AM 145, AC 80, AP 67, RR 40). I didn't use a bigger floor like 1,000, because it would have hidden AL, MA, SE and PI, which are exactly the four worst states.

### A3 – Reviews for late vs on-time orders ([P1_A3](pipelines/P1_A3_reviews_late_vs_on_time.js), screenshot 50)

Same population, but only orders that have a review (95,560 of the 96,203). "Low" means 1 or 2 stars.

| Delivery | Reviewed orders | Avg score | 1–2 stars | 5 stars |
| --- | ---: | ---: | ---: | ---: |
| On time | 89,182 | **4.29** | 9.25% | 62.28% |
| Late | 6,378 | **2.27** | **62.42%** | 16.54% |

### A4 – Late rate by month ([P1_A4](pipelines/P1_A4_late_rate_by_month.js), screenshots 51–54)

Most months are somewhere between 1% and 7% late. Three months stick out:

| Month | Delivered | Late % |
| --- | ---: | ---: |
| Nov 2017 | 7,288 | **12.4** (the busiest month, Black Friday) |
| Feb 2018 | 6,555 | **14.1** |
| Mar 2018 | 7,003 | **19.0** |
| a normal month, e.g. Aug 2017 | 4,193 | 2.9 |

### What this tells us

**What I found.** Overall 6.8% of orders arrive late, but it's very uneven. The north-eastern states are the worst: AL 21.5%, MA 17.5%, SE 15.4%, then PI, CE and BA. That's 3 to 5 times the rate in the south-east and south (SP 4.5%, PR 4.1%, MG 4.6%), and those customers also wait about twice as long (around 20 days against 9–12). Rio de Janeiro is a different kind of problem: its rate (12.1%) isn't the highest, but it's so big that it produces 1,495 late orders, 23% of all late orders, from only 13% of orders. Lateness also jumps in particular months: Nov 2017 and Feb–Mar 2018.

**What it means for the business.** Late orders get much worse reviews: 2.27 stars on average against 4.29, and 62% of late orders get 1 or 2 stars compared with 9% of on-time ones. In this data, a late delivery goes together with an unhappy customer more clearly than anything else I looked at.

**What I'd recommend.**
1. Base the promised dates for AL, MA, SE, PI, CE and BA on how long deliveries there actually take, so the promise is one we can keep.
2. Look at the carrier contract for Rio de Janeiro first, since that's where the most late orders are.
3. Add carrier capacity, or give longer promises, before Black Friday and in the weeks after the holidays.
4. Message customers before their order misses its date.



## 4. Problem 2 – Category revenue, freight and satisfaction

| | |
| --- | --- |
| Stakeholder | category manager |
| Decision | which categories to protect and promote, where freight may be putting buyers off, and which big categories need their sellers and listings reviewed |
| Population | order lines (`items_clean`) from delivered orders |
| Period | orders placed Jan 2017 – Aug 2018 |
| Metric | **revenue** = sum of item `price` in R$ (freight not included); **freight share** = total freight ÷ total price × 100; **satisfaction** = average review score and % of 1–2 star reviews, counted per order per category |
| Fields needed | `category`, `price`, `freight`, `order_id`, `status`, `month`, `review_score`, `is_late` (all in `items_clean`) |

### B1 – Top 10 categories by revenue ([P2_B1](pipelines/P2_B1_revenue_by_category.js), screenshots 38–40)

Stages: `$match` the delivered orders in the period; `$group` by category, adding up items, revenue and freight, and collecting order ids with `$addToSet` (so an order with 3 lines counts as one order); `$project` turns the set of ids into a count with `$size` and works out average price and freight share; then `$sort` by revenue and `$limit` 10.

| Category | Items | Orders | Revenue (R$) | Avg price (R$) | Freight as % of price |
| --- | ---: | ---: | ---: | ---: | ---: |
| health_beauty | 9,422 | 8,610 | **1,229,558** | 130.50 | 14.5 |
| watches_gifts | 5,855 | 5,491 | **1,163,466** | 198.71 | 8.4 |
| bed_bath_table | 10,945 | 9,267 | **1,022,956** | 93.46 | 19.7 |
| sports_leisure | 8,414 | 7,513 | 952,840 | 113.24 | 17.1 |
| computers_accessories | 7,632 | 6,518 | 888,056 | 116.36 | 16.2 |
| furniture_decor | 8,095 | 6,258 | 706,237 | 87.24 | **23.7** |
| housewares | 6,783 | 5,734 | 614,342 | 90.57 | **23.2** |
| cool_stuff | 3,711 | 3,552 | 609,158 | 164.15 | 13.3 |
| auto | 4,132 | 3,802 | 577,838 | 139.84 | 15.6 |
| garden_tools | 4,263 | 3,443 | 469,135 | 110.05 | 20.6 |

These 10 categories (out of 74) bring in R$ 8.23 million, which is 62.5% of the R$ 13.18 million total (see R1).

### B2 – Satisfaction by category ([P2_B2](pipelines/P2_B2_satisfaction_by_category.js), screenshots 41–43)

```js
[
  { $match: { status: "delivered",
      month: { $gte: "2017-01", $lte: "2018-08" },
      review_score: { $ne: null } } },
  { $group: { _id: { order: "$order_id", category: "$category" },
      score: { $first: "$review_score" },
      late: { $first: "$is_late" } } },
  { $group: { _id: "$_id.category",
      orders: { $sum: 1 },
      avg_score: { $avg: "$score" },
      low: { $sum: { $cond: [{ $lte: ["$score", 2] }, 1, 0] } },
      late: { $sum: { $cond: ["$late", 1, 0] } } } },
  { $match: { orders: { $gte: 1000 } } },
  { $project: { orders: 1, avg_score: { $round: ["$avg_score", 2] },
      low_pct: { $round: [ { $multiply: [
        { $divide: ["$low", "$orders"] }, 100 ] }, 1 ] },
      late_pct: { $round: [ { $multiply: [
        { $divide: ["$late", "$orders"] }, 100 ] }, 1 ] } } },
  { $sort: { avg_score: 1 } }
]
```

I needed two `$group` stages because a review belongs to an order, not to an item. The first group squeezes an order's lines in the same category into one record, so someone who bought 3 towels isn't counted as 3 reviews. The second group then counts orders per category. Again the floor (`$match` on orders) has to come after the grouping.

**Why a floor of 1,000 orders.** Review scores have a standard deviation of about 1.3 stars, so with 1,000 orders the average is accurate to roughly ±0.08 stars, and a 15% share of bad reviews to about ±2.2 points. That's precise enough to compare categories whose averages differ by a few tenths. 22 categories make it. Small ones can look awful on very little evidence (`fashion_male_clothing` has 104 orders and 3.85 stars), so I didn't rank them.

The bottom and top of the 22:

| Category | Reviewed orders | Avg score | 1–2 stars | Late % |
| --- | ---: | ---: | ---: | ---: |
| office_furniture | 1,239 | **3.65** | **21.7%** | 8.0 |
| bed_bath_table | 9,172 | 4.00 | 16.0% | 7.3 |
| unknown (no category) | 1,380 | 4.01 | 17.5% | 7.2 |
| telephony | 4,062 | 4.05 | 14.1% | 7.1 |
| furniture_decor | 6,212 | 4.06 | 15.3% | 7.1 |
| computers_accessories | 6,487 | 4.08 | 14.5% | 6.3 |
| … 14 more … | | | | |
| stationery | 2,251 | 4.30 | 10.0% | 6.5 |
| luggage_accessories | 1,015 | **4.37** | 8.2% | 4.2 |

### What this tells us

**What I found.** Revenue is concentrated: 10 categories make 62.5% of it. Health & beauty and watches & gifts are on top, and watches & gifts gets there with high prices (about R$ 199 an item) and the lowest freight share (8%). Bulky home goods pay the most freight compared with their price: furniture_decor 23.7%, housewares 23.2%, garden_tools 20.6%. Among the 22 big categories, office_furniture has clearly the worst reviews (3.65 stars, 22% of orders rated 1–2 stars). Bed_bath_table, which has more orders than any other category, comes second worst at 4.00.

**What it means for the business.** Office furniture is late 8.0% of the time, only a bit above the 6.8% average, so late delivery by itself doesn't explain why it's more than 0.3 stars behind the next category. Something else about these orders is letting customers down. Bed_bath_table matters more in raw numbers: 16% of 9,172 orders is roughly 1,470 unhappy customers in one category.

**What I'd recommend.**
1. Keep health_beauty and watches_gifts strong in promotions, since they carry the most revenue.
2. Review office_furniture sellers and listings: read the 1–2 star reviews, and check the photos, sizes and assembly information. A minimum quality standard for sellers in this category could help.
3. For furniture_decor and housewares, try freight discounts or sellers closer to the customer, since freight is almost a quarter of the price.
4. Get the 610 products without a category categorised. They account for 1,380 orders and score below the 4.16 average.



## 5. Making sure the numbers add up

| Check | How | Result |
| --- | --- | --- |
| Import | documents in each `_raw` collection vs rows in the CSV | all 8 match (screenshots 02–09) |
| A1 vs A2 | A1 total vs all 27 states added up | 95,354 in the 21 ranked states + 849 below the floor = **96,203**, same as A1 |
| A1 vs A3 | reviewed + not reviewed | 89,182 + 6,378 = 95,560 reviewed, + 643 not reviewed = 96,203 |
| A1 vs A4 | the 20 months added up | 96,203 |
| B1 total ([R1](pipelines/R1_reconcile_items_totals.js), screenshot 44) | same `$match` as B1 but grouped with `_id: null` | 109,880 items, 74 categories, revenue **R$ 13,181,027.13**, freight R$ 2,192,092.88; the B1 rows are part of this |
| items in scope | items_clean (112,650) minus lines that aren't delivered or are outside the period | 109,880 |
| payments vs goods + freight ([R2](pipelines/R2_reconcile_payments.js), screenshots 55–56) | join `items_by_order` to `payments_by_order` by `_id` and list orders that differ by more than R$ 1 | **250 of 98,666 orders (0.25%)**. 232 paid more, which fits with interest on paying in instalments; 18 paid less, including 1 order with no payment at all. Over all orders, R$ 15,843,553 billed vs R$ 15,846,280 paid, only 0.02% apart. |
| separate recount | recalculated every number in sections 3–5 straight from the CSV files with a script outside MongoDB | everything matches |

## 6. How to run it again

1. Make a database called `Assignment2`. For each CSV, make the matching `_raw` collection and import it with Add Data → Import JSON or CSV. Leave "Ignore empty strings" ticked and set every id and zip-code column to String.
2. Run the filters in [queries/documents_tab_checks.js](queries/documents_tab_checks.js) (Documents tab) and the pipelines `Q1` (on reviews_raw) and `Q2` (on products_raw).
3. In the Aggregations tab (text mode), run C1 to C8 in order, each on the collection in the "Runs on" column of the cleaning table. Say yes when Compass warns about `$out`.
4. Run P1_A1 to P1_A4 on `orders_clean`, P2_B1, P2_B2 and R1 on `items_clean`, and R2 on `items_by_order`. The expected results are the tables above. Use **Run** and not just the preview, because the preview only looks at the first 100,000 documents and `items_clean` has 112,650.

## Files

```
assignment2/
├── README.md
├── queries/documents_tab_checks.js   Documents-tab filters, with the counts I got
├── pipelines/                        Q1–Q2 checks, C1–C8 cleaning, P1_A1–A4, P2_B1–B2, R1–R2
└── screenshots/                      01–56, numbered in the order I did the work
```

No connection string or password is saved anywhere in this folder.


