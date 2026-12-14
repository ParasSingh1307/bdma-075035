[
  { $match: { "book.bookId": {
      $nin: ["B9997", "B9998", "B9999"] } } },
  { $group: { _id: "$book.bookId",
      title: { $first: "$book.title" },
      author: { $first: "$book.author" },
      genre: { $first: "$book.genre" },
      publishedYear: { $first: "$book.publishedYear" } } },
  { $sort: { _id: 1 } },
  { $project: { _id: 0, bookId: "$_id", title: 1,
      author: 1, genre: 1, publishedYear: 1 } },
  { $out: "books_clean" }
]
