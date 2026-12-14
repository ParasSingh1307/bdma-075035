# Assignment 1 – MongoDB Basics & Data Preparation

Paras Singh · Roll no. 075035 · Big Data Management & Analytics

For this assignment I picked a library. The idea is a public library in Delhi NCR with four branches (Delhi Connaught, Faridabad NIT, Gurugram Central and Noida Sector 18) that lends books to its members. One document in the raw file is one loan: a member borrowing one book on one day.



## 1. Where the data comes from

The data is made up. None of it describes real people, books or libraries. The names are random first name + surname combinations, the authors are placeholders like "Author CA", and every email ends in `example.com`, which is a domain reserved for examples.

The raw file is `data/loans_raw.json` (5,040 loans). It was produced by a small script (written with AI help) that follows the rules below. On purpose, the script also put mistakes into the data, so that there would be something real to clean: duplicates, dates stored as text, spelling variants, negative fines and so on. Section 4 goes through all of them.

The loans were issued between 1 Jan 2024 and 31 Dec 2024. Loans still open are shown as they stood on 1 Jan 2025.

Rules the data follows:

| Rule | How it works |
| --- | --- |
| Due date | loan date + 14 days, plus 7 days for each renewal (0 to 2 renewals allowed). Screenshot 26 checks this. |
| Late fine | ₹2 for every day between the due date and the return date |
| Lost book | flat ₹500 fine and no return date |
| Overdue / Active | not returned yet; Overdue if it was due before 1 Jan 2025, Active if not |
| Ratings | optional, and only possible on returned loans |

## 2. How the data is related

There are three things in this data: **members**, **books** and **loans**. A member can have many loans and a book can be lent many times, so both are one-to-many with loans.

```
members (memberId) 1 ──── many  loans  many ──── 1 (bookId) books
                                  │
                                  ├── branch   (embedded object)
                                  ├── fines    (embedded array)
                                  ├── ratings  (embedded object)
                                  └── lost     (embedded object, only on lost loans)
```

What I embedded and what I referenced:

| Link | Embedded or referenced | Reason |
| --- | --- | --- |
| Member → loans | Referenced through `memberId` | A member has many loans and the list keeps growing. If a member changes their email it should change in one place only. |
| Book → loans | Referenced through `bookId` | Same reasons. The book catalogue is also useful on its own, even for books nobody has borrowed. |
| Loan → fines | Embedded as an array | A fine belongs to exactly one loan and is always read together with it. There is at most one fine per loan here, so the array stays small. |
| Loan → ratings, lost reason | Embedded | One per loan, means nothing without the loan, and simply left out when it does not apply. |
| Loan → branch | Embedded (just the names) | There are only four branches and I store nothing else about them, so a separate collection would add nothing. |

The raw file did it the other way: it copied the whole member and the whole book into every loan. You can see the problem this causes in the data itself. The same member shows up as "Senior" on one loan and "senior" on another, because the same fact was typed many times. After splitting members and books into their own collections, each fact is stored once.

### Sample documents

One loan from `loans_clean` (also shown in screenshot 41), and the member and book it points to:

```js
// loans_clean
{
  loanId: "L00110",
  loanDate: ISODate("2024-06-21"), dueDate: ISODate("2024-07-05"),
  returnDate: ISODate("2024-07-15"),
  renewals: 0, status: "Returned",
  branch: { issuedAt: "Gurugram Central", returnedTo: "Faridabad NIT" },
  ratings: { book: 4, service: 5 },
  fines: [ { type: "late", daysLate: 10, amountINR: 20 } ],
  fineTotalINR: 20,
  memberId: "M0276",
  bookId: "B0334"
}

// members_clean  (memberId: "M0276")
{ memberId: "M0276", name: "Aditya Iyer", email: "aditya.iyer276@example.com",
  joinDate: ISODate("2022-04-17"), membershipType: "Senior", city: "Noida" }

// books_clean  (bookId: "B0334")
{ bookId: "B0334", title: "The Quiet Mountain Vol 7", author: "Author CA",
  genre: "Fiction", publishedYear: 2014 }
```

The loan was returned 10 days after the due date, so it has one late fine of 10 × ₹2 = ₹20, and `fineTotalINR` matches.

## 3. Data dictionary

**loans_clean** (5,000 documents)

| Field | Type | Meaning / allowed values | Can it be missing? |
| --- | --- | --- | --- |
| `loanId` | string | `L` + 5 digits, unique | No |
| `memberId` | string | `M` + 4 digits, must exist in `members_clean` | No |
| `bookId` | string | `B` + 4 digits, must exist in `books_clean` | No |
| `loanDate`, `dueDate` | date (UTC) | day the book was issued, day it is due | No |
| `returnDate` | date (UTC) | day it came back | Yes, if not returned yet or lost |
| `renewals` | int | 0, 1 or 2 | No |
| `status` | string | Active, Returned, Overdue, Lost | No |
| `branch.issuedAt` | string | one of the four branches | No |
| `branch.returnedTo` | string | one of the four branches, can be different from `issuedAt` | Yes, if not returned |
| `ratings.book`, `ratings.service` | int | 1 to 5 | Yes, if the member didn't rate, or the book score was invalid and removed |
| `lost.reason` | string | Reported lost by member, Damaged beyond repair, Not returned after 60 days | Yes, only lost loans have it |
| `fines` | array | empty if there is no fine | No |
| `fines.type` | string | late, lost_book | No |
| `fines.daysLate` | int, days | 1 to 10 | Yes, only late fines have it |
| `fines.amountINR` | int, ₹ | 0 or more | No |
| `fineTotalINR` | int, ₹ | sum of `fines.amountINR` | No |

**members_clean** (500 documents)

| Field | Type | Meaning / allowed values | Can it be missing? |
| --- | --- | --- | --- |
| `memberId` | string | unique id | No |
| `name` | string | full name (two members can share a name) | No |
| `email` | string | contact email | Yes: `null` means we don't know it (6 members) |
| `joinDate` | date (UTC) | between 2021 and 2023 | No |
| `membershipType` | string | Adult, Senior, Student | No |
| `city` | string | Delhi, Faridabad, Gurugram, Noida | No |

**books_clean** (993 documents)

| Field | Type | Meaning / allowed values | Can it be missing? |
| --- | --- | --- | --- |
| `bookId` | string | unique id | No |
| `title`, `author` | string | title, and a placeholder author name | No |
| `genre` | string | Biography, Fantasy, Fiction, History, Mystery, Science Fiction, Self-Help, Technology | No |
| `publishedYear` | int, year | 1990 to 2023 | No |

## 4. Cleaning log

I did the cleaning in three steps: find the problems on the raw data, fix them with pipelines, then check the clean data again.

### Step 1 – finding the problems

Every problem was found with a query on the raw collection `Assignment1`. The "Before" number is the count Compass shows at the top right of the Documents tab ("1 – n of N"), or the pipeline output.

| # | Problem | Query I used | Before | Screenshot |
| --- | --- | --- | ---: | --- |
| 1 | Same loan stored twice | pipeline `00a` | 40 | 14 |
| 2 | `loanDate` stored as text, e.g. `13/08/2024` | `{ loanDate: { $type: "string" } }` | 30 | 02 |
| 3 | `publishedYear` stored as text | `{ "book.publishedYear": { $type: "string" } }` | 20 | 03 |
| 4 | No status | `{ status: { $exists: false } }` | 20 | 04 |
| 5 | Status spelled differently (`RETURNED `, `overdue`) | `{ status: { $exists: true, $nin: ["Active", "Returned", "Overdue", "Lost"] } }` | 24 | 05 |
| 6 | Membership spelled differently (`adult`) | `{ "member.membershipType": { $nin: ["Adult", "Senior", "Student"] } }` | 15 | 06 |
| 7 | Genre spelled differently (`Mistery`, `sci fi`) | `{ "book.genre": { $in: ["mystery", "MYSTERY ", "Mistery", "Sci-Fi", "sci fi", "science fiction"] } }` | 16 | 07 |
| 8 | Branch name with a leading space or in lower case | `{ "branch.issuedAt": { $regex: "^ \|^[a-z]" } }` | 15 | 08 |
| 9 | Email blank or missing | `{ $or: [ { "member.email": "" }, { "member.email": { $exists: false } } ] }` | 65 | 09 |
| 10 | Negative fine | `{ "fines.amountINR": { $lt: 0 } }` | 12 | 10 |
| 11 | Book rating outside 1–5 | `{ $or: [ { "ratings.book": { $lt: 1 } }, { "ratings.book": { $gt: 5 } } ] }` | 12 | 11 |
| 12 | Placeholder member id `M9999` used for 10 different people | `{ "member.memberId": "M9999" }` | 10 | 12 |
| 13 | Placeholder book ids used for many different titles | `{ "book.bookId": { $in: ["B9997", "B9998", "B9999"] } }` | 25 | 13 |
| 14 | Returned before it was borrowed | pipeline `00b` | 25 | 15 |
| 15 | `fineTotalINR` doesn't equal the sum of the fines | pipeline `00c` | 10 | 16 |

### Step 2 – fixing them

Each pipeline reads one collection and writes a new one with `$out`, so nothing gets overwritten and every stage can be checked.

| Pipeline | Reads | Writes | Fixes problem | What it does | Screenshot |
| --- | --- | --- | --- | --- | --- |
| `01` | `Assignment1` | `loans_step1` | 1 | Groups on every field, so only exact copies get merged. 5,040 loans became 5,000, so all 40 duplicates really were exact copies. | 17, 18 |
| `02` | `loans_step1` | `loans_step2` | 5–8 | `$cond` swaps each wrong spelling for the right one and leaves everything else alone | 19 |
| `03` | `loans_step2` | `loans_step3` | 2, 3, 4, 10, 11, 14, 15 | see the notes below | 20 |
| `04` | `loans_step3` | `members_clean` | 9 | one document per member; blank or missing emails become `null` | 21 |
| `05` | `loans_step3` | `books_clean` | – | one document per book | 22 |
| `06` | `loans_step3` | `loans_clean` | 12, 13 | finds the real member by email and the real book by title, then keeps only the ids | 23 |

What pipeline `03` does, and why:

- Text dates are read as day/month/year. I checked this against the due-date rule: read that way, the due date always comes out right.
- Of the 20 loans with no status, 19 have a return date, so they must be Returned. The last one wasn't due yet, so it's Active.
- Where the return date is before the loan date, the two dates were clearly swapped, so I swap them back. After that the due-date rule holds for these loans too.
- Negative fines get their sign flipped, and then `fineTotalINR` is recalculated from the fines.
- Impossible book ratings are removed, because there's no way to know what the real score was. The service rating on the same loan is kept.

### Step 3 – checking the clean data

| Check | Result | Screenshot |
| --- | --- | --- |
| One query (file `09`) that looks for text dates, bad statuses, bad branches, negative fines, bad ratings and placeholder ids all at once | 0 documents | 24 |
| Every loan has exactly one member and one book, and its fine total is right (`07`) | 5,000 out of 5,000 on all three | 25 |
| Loan length for 0, 1 and 2 renewals (`08`) | only 14, 21 and 28 days | 26 |
| Emails still unknown: `{ email: null }` on `members_clean` | 6 members | 38 |

One thing I couldn't fix: the 65 loans with no email all belong to 6 members who don't have an email on any of their loans. I kept them and marked the email as unknown (`null`) instead of guessing.

## 5. Queries

### Creating and inserting

- Creating the data: in `Assignment1`, Add Data → Import JSON or CSV file → `data/loans_raw.json` (screenshot 01).
- Inserting: Add Data → Insert document, pasting the two loans in `pipelines/insert_demo_documents.js` into a collection called `insert_demo` (screenshots 39, 40). Both loans use a real member id and real book ids, so they fit the referenced design.

### Documents tab, on `loans_clean`

| # | Filter | Project | Sort / limit | What came back | Screenshot |
| --- | --- | --- | --- | --- | --- |
| D1 | `{ status: "Overdue" }` | `{ _id: 0, loanId: 1, memberId: 1, bookId: 1, dueDate: 1 }` | `{ dueDate: 1, loanId: 1 }`, limit 10 | The ten loans that have been overdue the longest. The oldest, L01504, was due back on 18 Jan 2024. | 27 |
| D2 | `{ status: "Lost", "branch.issuedAt": "Delhi Connaught" }` | `{ _id: 0, loanId: 1, loanDate: 1, "lost.reason": 1, fineTotalINR: 1 }` | `{ loanDate: -1 }` | 41 of the 178 lost books were issued at Delhi Connaught. This uses dot notation to reach inside the embedded `branch`. | 28 |
| D3 | `{ fines: { $elemMatch: { type: "late", daysLate: { $gte: 8 } } } }` | `{ _id: 0, loanId: 1, fines: 1 }` | `{ "fines.daysLate": -1, loanId: 1 }` | 465 loans came back 8 or more days late. `$elemMatch` makes sure both conditions are true for the same fine. | 29 |
| D4 | `{ status: "Returned", ratings: { $exists: false } }` | `{ _id: 0, loanId: 1, status: 1, returnDate: 1, ratings: 1 }` | `{ returnDate: -1 }` | 1,278 of the 4,185 returned loans were never rated. | 30 |
| D5 | `{ memberId: "M0160" }` | `{ _id: 0, loanId: 1, memberId: 1, bookId: 1, loanDate: 1, status: 1 }` | `{ loanDate: -1 }` | This member has 24 loans. Running the same filter on `members_clean` shows it's Vihaan Kapoor, i.e. following the reference by hand. | 31, 37 |

### Aggregations tab, on `loans_clean`

| # | Stages | What came back | Screenshot |
| --- | --- | --- | --- |
| A1 | `$group`, `$sort` | Returned 4,185, Overdue 376, Active 261, Lost 178. Together that's 5,000, so no loan is missing a status. | 32 |
| A2 | `$match`, `$sort`, `$limit`, `$lookup`, `$unwind`, `$project` | A reminder list for overdue loans with the member's name and email and the book title, joined through the ids. | 33 |
| A3 | `$match`, `$lookup`, `$unwind`, `$group`, `$project`, `$sort` | Share of returned loans that came back late: Student 40.57% (542 of 1,336), Senior 39.35% (608 of 1,545), Adult 39.03% (509 of 1,304). The gap is only about 1.5 points, which is too small to treat any group differently. | 34 |
| A4 | `$lookup`, `$unwind`, `$group`, `$sort` | Fantasy is borrowed most (695 loans) and Science Fiction least (561). The eight genres add up to 5,000. | 35 |
| A5 | `$unwind`, `$group`, `$sort` | Lost-book fines ₹89,000 (178 fines) and late fines ₹17,988 (1,659 fines), so ₹1,06,988 in total. | 36 |

## 6. How to run it again

1. Create a database and import `data/loans_raw.json` into a collection called `Assignment1` (Add Data → Import JSON or CSV file).
2. Optional: run the find queries from the Step 1 table and pipelines `00a`, `00b`, `00c` on `Assignment1` to see the problems.
3. In the Aggregations tab (text mode), run `01` → `06` in that order, each on the collection in the "Reads" column of the Step 2 table. Say yes when Compass warns that `$out` will write a collection.
4. Run the checks `07` and `08` (Aggregations tab) and the filter in `09` (Documents tab) on `loans_clean`. Expected results are in the Step 3 table.
5. Run the queries D1–D5 (Documents tab) and A1–A5 (Aggregations tab) on `loans_clean`. Expected results are in the tables above.

The cleaned collections are also exported in `data/` (`loans_clean.json`, `members_clean.json`, `books_clean.json`) so the results can be checked without rerunning anything.

## 7. Limitations

- The data is synthetic, so the results (for example the late-return rates in A3) say nothing about real libraries. They only show that the queries work and the cleaning is correct.
- Matching placeholder members by email and placeholder books by title only works because emails and titles are unique in this data. With real data, two people could share an email or two books a title.
- Six members have no email anywhere, so the A2 reminder list can't reach them.
- Removed book ratings (12 loans) make the average rating very slightly less complete.

## Files

```
assignment1/
├── README.md
├── data/          loans_raw.json (raw), loans_clean.json, members_clean.json, books_clean.json
├── pipelines/     00a–00c finding problems, 01–06 cleaning, 07–09 checks, A1–A5 analysis,
│                  insert_demo_documents.js
└── screenshots/   01–41
```

No connection string is saved anywhere in this folder.

AI use: I used AI to write the script that generated `loans_raw.json` and to help write the README; I did queries, analysis, verification of result and interpretations in Compass myself. 
