export default [
 "teams(id INTEGER PRIMARY KEY, name TEXT)\ntickets(id INTEGER PRIMARY KEY, team_id INTEGER, priority INTEGER, minutes INTEGER)",
 [
  [
   [
    [
     1,
     "API"
    ],
    [
     2,
     "Web"
    ],
    [
     3,
     "Ops"
    ]
   ],
   [
    [
     1,
     1,
     3,
     10
    ],
    [
     2,
     1,
     1,
     null
    ],
    [
     3,
     2,
     3,
     30
    ],
    [
     4,
     1,
     2,
     20
    ],
    [
     5,
     2,
     3,
     30
    ]
   ]
  ],
  [
   [
    [
     1,
     "A"
    ],
    [
     2,
     "B"
    ]
   ],
   [
    [
     3,
     2,
     1,
     0
    ],
    [
     1,
     1,
     3,
     null
    ],
    [
     2,
     2,
     2,
     null
    ]
   ]
  ],
  [
   [],
   []
  ],
  [
   [
    [
     1,
     "Solo"
    ]
   ],
   []
  ],
  [
   [
    [
     1,
     "One"
    ],
    [
     2,
     "Two"
    ]
   ],
   [
    [
     4,
     1,
     1,
     7
    ],
    [
     1,
     1,
     2,
     7
    ],
    [
     3,
     2,
     3,
     6
    ],
    [
     2,
     2,
     3,
     7
    ]
   ]
  ]
 ],
 [
  [
   "single",
   "Python",
   "Easy",
   "First unique character",
   "A log viewer highlights the first character that occurs exactly once in a line. Scan the entire line before deciding which character to select. Uppercase and lowercase letters count separately, and spaces participate just like letters.",
   "A string of up to 10,000 characters.",
   "Return its zero-based index, or -1 if none exists.",
   "In swiss, s occurs three times. The next character w occurs only once, at index 1.",
   "Count first, then scan in original order.",
   [
    [
     "swiss",
     1
    ],
    [
     "abba",
     -1
    ],
    [
     "",
     -1
    ],
    [
     "aA",
     0
    ],
    [
     "  x",
     2
    ]
   ],
   null
  ],
  [
   "rotate",
   "Python",
   "Easy",
   "Rotate the duty roster",
   "A team rotates the on-call roster by moving the last member to the front once per day. Produce the roster after k days without simulating each day. Repeated names are separate positions. An empty roster remains empty.",
   "[names, k], up to 10,000 strings and 0 ≤ k ≤ 10⁹.",
   "A list in the new order.",
   "Two moves take C to the front, then B. The result starts with B and ends with A.",
   "Reduce k by the roster length.",
   [
    [
     [
      [
       "A",
       "B",
       "C"
      ],
      2
     ],
     [
      "B",
      "C",
      "A"
     ]
    ],
    [
     [
      [],
      4
     ],
     []
    ],
    [
     [
      [
       "A",
       "B"
      ],
      0
     ],
     [
      "A",
      "B"
     ]
    ],
    [
     [
      [
       "a"
      ],
      99
     ],
     [
      "a"
     ]
    ],
    [
     [
      [
       "a",
       "b"
      ],
      5
     ],
     [
      "b",
      "a"
     ]
    ]
   ],
   null
  ],
  [
   "prefix",
   "Python",
   "Easy",
   "Shared file prefix",
   "An autocomplete tool suggests only characters shared by every filename from the beginning. Find the longest such prefix without sorting the letters inside a name. Treat case as significant. If the list is empty or the first characters differ, return an empty string.",
   "Up to 500 strings, each at most 100 characters.",
   "The shared prefix as a string.",
   "Both filenames start with report. The very next characters are different, so the suggestion stops there.",
   "Compare each column until the first disagreement.",
   [
    [
     [
      "report1",
      "report2"
     ],
     "report"
    ],
    [
     [
      "a",
      "B"
     ],
     ""
    ],
    [
     [],
     ""
    ],
    [
     [
      "test"
     ],
     "test"
    ],
    [
     [
      "",
      "abc"
     ],
     ""
    ]
   ],
   null
  ],
  [
   "missing",
   "Python",
   "Easy",
   "Missing ticket number",
   "Ticket numbers start at 1 and end at n. Exactly one ticket is missing from the export, and the remaining numbers appear once each in an arbitrary order. Recover the missing number using the list length, including the case where the export is empty.",
   "An array of n−1 different integers from 1 to n, n ≤ 100,000.",
   "One missing integer.",
   "There are three entries, so the expected range is 1 to 4. Only 3 is absent.",
   "Compare the expected sum with the actual sum.",
   [
    [
     [
      4,
      1,
      2
     ],
     3
    ],
    [
     [],
     1
    ],
    [
     [
      1
     ],
     2
    ],
    [
     [
      2
     ],
     1
    ],
    [
     [
      1,
      2,
      3
     ],
     4
    ]
   ],
   null
  ],
  [
   "runs",
   "Python",
   "Easy",
   "Compress repeated events",
   "A device repeats its current state until it changes. Compress each consecutive run into a pair containing the state and the number of times it appeared. Do not merge separate runs of the same state. Keep the order of the input.",
   "A string of up to 10,000 uppercase letters.",
   "A list of [letter, count] pairs.",
   "The two leading A events form one run. B interrupts it, so the final A starts a fresh run.",
   "Track the last emitted letter.",
   [
    [
     "AABA",
     [
      [
       "A",
       2
      ],
      [
       "B",
       1
      ],
      [
       "A",
       1
      ]
     ]
    ],
    [
     "X",
     [
      [
       "X",
       1
      ]
     ]
    ],
    [
     "",
     []
    ],
    [
     "BBCC",
     [
      [
       "B",
       2
      ],
      [
       "C",
       2
      ]
     ]
    ],
    [
     "ABAB",
     [
      [
       "A",
       1
      ],
      [
       "B",
       1
      ],
      [
       "A",
       1
      ],
      [
       "B",
       1
      ]
     ]
    ]
   ],
   null
  ],
  [
   "target",
   "Python",
   "Medium",
   "Count matching pairs",
   "A store wants to count pairs of different product positions that add up to a voucher amount. Prices can repeat and may include refunds. Count an unordered pair only once. Two equal values are allowed when they come from different positions.",
   "[prices, target], up to 100,000 signed integer prices.",
   "Number of index pairs i < j whose sum equals target.",
   "Each of the two 2s can pair with the 3. The 1 has no matching 4.",
   "Store frequencies of earlier prices.",
   [
    [
     [
      [
       1,
       2,
       2,
       3
      ],
      5
     ],
     2
    ],
    [
     [
      [
       2,
       2,
       2
      ],
      4
     ],
     3
    ],
    [
     [
      [],
      0
     ],
     0
    ],
    [
     [
      [
       -1,
       0,
       1
      ],
      0
     ],
     1
    ],
    [
     [
      [
       0,
       0
      ],
      0
     ],
     1
    ]
   ],
   null
  ],
  [
   "nested",
   "Python",
   "Medium",
   "Validate nested brackets",
   "A configuration editor must detect mismatched delimiter pairs before saving. Each closing bracket must match the most recent unclosed opener. Ignore any character that is not a round, square or curly bracket. A line with no brackets is valid.",
   "One string with at most 50,000 characters. No quoting rules.",
   "True if balanced, otherwise False.",
   "The inner square brackets close before the outer parentheses, so the nesting is valid.",
   "Use a stack of opening delimiters.",
   [
    [
     "f([x])",
     true
    ],
    [
     "([)]",
     false
    ],
    [
     "",
     true
    ],
    [
     "}",
     false
    ],
    [
     "{a}",
     true
    ],
    [
     "((",
     false
    ]
   ],
   null
  ],
  [
   "streak",
   "Python",
   "Medium",
   "Longest attendance streak",
   "A school receives attendance dates as integer day numbers. Records arrive out of order, and a student may check in twice on one day. Find the longest uninterrupted sequence of distinct days. A repeated check-in never extends a streak.",
   "Up to 100,000 nonnegative integer days.",
   "Length of the longest consecutive run, or zero for no records.",
   "Days 2, 3 and 4 form one stretch. The second 3 adds nothing and 8 stands alone.",
   "Start counting only where the previous day is absent.",
   [
    [
     [
      4,
      2,
      3,
      3,
      8
     ],
     3
    ],
    [
     [],
     0
    ],
    [
     [
      9
     ],
     1
    ],
    [
     [
      1,
      3
     ],
     1
    ],
    [
     [
      0,
      2,
      1
     ],
     3
    ]
   ],
   null
  ],
  [
   "anagrams",
   "Python",
   "Medium",
   "Group rearranged words",
   "A word game groups words that use exactly the same letters with the same multiplicities. Group order follows the first occurrence of each letter signature. Preserve input order and repeated entries inside each group. Empty words may appear.",
   "Up to 1,000 lowercase words of length 0–50.",
   "A list of lists of original words.",
   "eat and tea have the same three letters. The signature of tan appears second, so its group comes second.",
   "Use sorted letters as a dictionary key.",
   [
    [
     [
      "eat",
      "tan",
      "tea"
     ],
     [
      [
       "eat",
       "tea"
      ],
      [
       "tan"
      ]
     ]
    ],
    [
     [
      "",
      ""
     ],
     [
      [
       "",
       ""
      ]
     ]
    ],
    [
     [],
     []
    ],
    [
     [
      "a",
      "aa"
     ],
     [
      [
       "a"
      ],
      [
       "aa"
      ]
     ]
    ],
    [
     [
      "ab",
      "ba",
      "ab"
     ],
     [
      [
       "ab",
       "ba",
       "ab"
      ]
     ]
    ]
   ],
   null
  ],
  [
   "pivot",
   "Python",
   "Medium",
   "Find the balance point",
   "A balance sheet contains daily changes, including negative adjustments. Find the earliest position where the sum of everything strictly before it equals the sum of everything strictly after it. Exclude the entry at the position from both sides. Empty sides sum to zero.",
   "Up to 100,000 signed integers.",
   "The first zero-based index, or -1 if there is no balance point.",
   "Before 7 the sum is 1 + 2. After 7 the sum is 3, so index 2 balances.",
   "Keep a running left total and subtract from the full sum.",
   [
    [
     [
      1,
      2,
      7,
      3
     ],
     2
    ],
    [
     [
      0,
      0
     ],
     0
    ],
    [
     [],
     -1
    ],
    [
     [
      1,
      2
     ],
     -1
    ],
    [
     [
      -1,
      0,
      -1
     ],
     1
    ]
   ],
   null
  ],
  [
   "subsum",
   "Python",
   "Hard",
   "Count exact-sum intervals",
   "A finance team searches for consecutive ledger entries whose net value equals a target. Refunds and zero entries make it unsafe to stop when a partial total exceeds the target. Count every nonempty interval, including overlapping ones, exactly once.",
   "[entries, target] with up to 100,000 signed integers.",
   "The number of qualifying intervals.",
   "The first two entries and the last two entries each total 3. Neither single entry reaches 3.",
   "Count earlier prefix sums equal to the current sum minus the target.",
   [
    [
     [
      [
       1,
       2,
       1
      ],
      3
     ],
     2
    ],
    [
     [
      [
       0,
       0,
       0
      ],
      0
     ],
     6
    ],
    [
     [
      [
       1,
       -1,
       1
      ],
      1
     ],
     3
    ],
    [
     [
      [],
      1
     ],
     0
    ],
    [
     [
      [
       4
      ],
      4
     ],
     1
    ]
   ],
   null
  ],
  [
   "change",
   "Python",
   "Hard",
   "Fewest vouchers",
   "Customers can combine any number of available voucher denominations to pay an exact balance. Every denomination has unlimited supply. Find the smallest number required, even when repeatedly choosing the largest available voucher gives a worse answer. No overpayment is permitted.",
   "[values, balance], up to 30 positive integer values and 0 ≤ balance ≤ 5,000.",
   "Minimum count, or -1 when impossible. Zero balance needs no vouchers.",
   "Two 3s pay 6. Starting with 4 would require two more 1s.",
   "Build the best answer for every smaller balance.",
   [
    [
     [
      [
       1,
       3,
       4
      ],
      6
     ],
     2
    ],
    [
     [
      [
       2
      ],
      3
     ],
     -1
    ],
    [
     [
      [],
      0
     ],
     0
    ],
    [
     [
      [],
      5
     ],
     -1
    ],
    [
     [
      [
       5
      ],
      10
     ],
     2
    ]
   ],
   null
  ],
  [
   "lis",
   "Python",
   "Hard",
   "Increasing readings",
   "Choose a sequence of sensor readings that strictly increases over time. You may skip readings but cannot reorder them. Equal readings cannot extend a sequence. Find the maximum possible length without enumerating every subset of the input.",
   "Up to 50,000 signed integer readings.",
   "One integer length, zero for empty input.",
   "Skipping 3 allows the sequence 1, 2, 4. The duplicate 2 cannot increase the length.",
   "Maintain the smallest possible ending value for each length.",
   [
    [
     [
      3,
      1,
      2,
      2,
      4
     ],
     3
    ],
    [
     [
      5,
      5
     ],
     1
    ],
    [
     [],
     0
    ],
    [
     [
      4,
      3,
      2
     ],
     1
    ],
    [
     [
      1,
      3,
      2,
      4
     ],
     3
    ]
   ],
   null
  ],
  [
   "water",
   "Python",
   "Hard",
   "Water on a roof",
   "A roof consists of adjacent columns of unit width with different heights. After rain, water drains off both outer edges but can collect between taller columns. Compute the total volume trapped above the columns after all excess water drains away.",
   "Up to 50,000 nonnegative integer heights.",
   "The integer number of water units.",
   "The shorter boundary is height 2. The two interior columns hold 2 and 1 units respectively.",
   "Compare the maximum heights to the left and right of each position.",
   [
    [
     [
      3,
      0,
      1,
      2
     ],
     3
    ],
    [
     [
      1,
      2,
      3
     ],
     0
    ],
    [
     [],
     0
    ],
    [
     [
      3,
      0,
      3
     ],
     3
    ],
    [
     [
      2,
      1
     ],
     0
    ]
   ],
   null
  ],
  [
   "headers",
   "Backend",
   "Easy",
   "Normalize request headers",
   "A gateway receives header pairs from different clients. Header names are case insensitive, and surrounding whitespace is insignificant. Lowercase and trim each name, trim the value without changing its case, and keep only the last occurrence of a repeated name.",
   "Up to 500 [name, value] string pairs. Names are nonempty after trimming.",
   "A dictionary of normalized names and values.",
   "The two headers normalize to the same key. The later value B replaces A.",
   "Assign to the normalized key on every iteration.",
   [
    [
     [
      [
       " X-ID",
       "A"
      ],
      [
       "x-id",
       " B "
      ]
     ],
     {
      "x-id": "B"
     }
    ],
    [
     [],
     {}
    ],
    [
     [
      [
       "Host",
       "A.B"
      ]
     ],
     {
      "host": "A.B"
     }
    ],
    [
     [
      [
       "A",
       ""
      ],
      [
       "B",
       "2"
      ]
     ],
     {
      "a": "",
      "b": "2"
     }
    ]
   ],
   null
  ],
  [
   "ttl",
   "Backend",
   "Easy",
   "Cache time remaining",
   "A cache stores the second a key was written and a lifetime in seconds. Readers need the number of whole seconds left before eviction. A key is stale at its exact expiry instant. Never report a negative lifetime even if the eviction worker is late.",
   "[written, lifetime, now], nonnegative integer seconds, now ≥ written.",
   "Remaining seconds as an integer.",
   "The key expires at 10 + 30 = 40. At time 25 it still has 15 seconds left.",
   "Compute expiry before subtracting the clock.",
   [
    [
     [
      10,
      30,
      25
     ],
     15
    ],
    [
     [
      10,
      30,
      40
     ],
     0
    ],
    [
     [
      0,
      0,
      2
     ],
     0
    ],
    [
     [
      4,
      3,
      4
     ],
     3
    ],
    [
     [
      0,
      1,
      9
     ],
     0
    ]
   ],
   null
  ],
  [
   "safe",
   "Backend",
   "Easy",
   "Retry eligible requests",
   "An HTTP client retries failed requests only when its policy permits both the method and the response code. Only GET, HEAD and PUT are eligible. Retry only 429, 502, 503 and 504. Method matching ignores case. All other combinations must be rejected.",
   "[method, status], an ASCII method and an integer from 100 to 599.",
   "Return a boolean retry decision.",
   "GET is eligible and 503 is temporary according to this policy. Both checks pass.",
   "Test membership in two sets.",
   [
    [
     [
      "GET",
      503
     ],
     true
    ],
    [
     [
      "POST",
      503
     ],
     false
    ],
    [
     [
      "head",
      429
     ],
     true
    ],
    [
     [
      "PUT",
      500
     ],
     false
    ],
    [
     [
      "GET",
      200
     ],
     false
    ]
   ],
   null
  ],
  [
   "batch",
   "Backend",
   "Easy",
   "Batch queue messages",
   "A notification worker sends IDs to an external service with a fixed maximum batch size. Split the queue into consecutive groups without sorting or deduplicating. The final group can be smaller. Never issue an empty batch, including when the queue itself is empty.",
   "[ids, size], at most 10,000 integer IDs and 1 ≤ size ≤ 500.",
   "An ordered list of lists.",
   "The first call sends 8 and 4. The final call sends 9 alone.",
   "Step through the queue in increments of size.",
   [
    [
     [
      [
       8,
       4,
       9
      ],
      2
     ],
     [
      [
       8,
       4
      ],
      [
       9
      ]
     ]
    ],
    [
     [
      [],
      2
     ],
     []
    ],
    [
     [
      [
       1,
       1
      ],
      1
     ],
     [
      [
       1
      ],
      [
       1
      ]
     ]
    ],
    [
     [
      [
       7
      ],
      9
     ],
     [
      [
       7
      ]
     ]
    ]
   ],
   null
  ],
  [
   "redact",
   "Backend",
   "Easy",
   "Redact structured logs",
   "Before recording a request, replace values for the fields password, secret and token with three asterisks. Compare field names without regard to case. Preserve original spelling, other values and every field, even if the sensitive value was empty. Only top-level fields are in scope.",
   "A flat dictionary with up to 500 string keys and string values.",
   "A dictionary with sensitive values replaced by ***.",
   "The key Token matches token regardless of case. The route is safe to retain.",
   "Normalize keys only for comparison.",
   [
    [
     {
      "Token": "demo",
      "path": "/"
     },
     {
      "Token": "***",
      "path": "/"
     }
    ],
    [
     {},
     {}
    ],
    [
     {
      "secret": ""
     },
     {
      "secret": "***"
     }
    ],
    [
     {
      "PASSWORD": "demo",
      "id": "7"
     },
     {
      "PASSWORD": "***",
      "id": "7"
     }
    ],
    [
     {
      "tokens": "3"
     },
     {
      "tokens": "3"
     }
    ]
   ],
   null
  ],
  [
   "query",
   "Backend",
   "Medium",
   "Collect repeated parameters",
   "A search endpoint accepts multiple values per parameter. Parse a raw query string without a leading question mark. Split on ampersands, then split each nonempty component at its first equals sign. A flag without an equals sign has an empty value. No URL decoding is required.",
   "Up to 5,000 characters. Parameter names are nonempty.",
   "A dictionary of lists preserving the order of values per name.",
   "tag appears twice and the flag has no assigned value. Both tag values must survive.",
   "Use partition to preserve additional equals signs.",
   [
    [
     "tag=a&flag&tag=b",
     {
      "tag": [
       "a",
       "b"
      ],
      "flag": [
       ""
      ]
     }
    ],
    [
     "x=a=b",
     {
      "x": [
       "a=b"
      ]
     }
    ],
    [
     "",
     {}
    ],
    [
     "x=&x=2",
     {
      "x": [
       "",
       "2"
      ]
     }
    ],
    [
     "a&&b",
     {
      "a": [
       ""
      ],
      "b": [
       ""
      ]
     }
    ]
   ],
   null
  ],
  [
   "percentile",
   "Backend",
   "Medium",
   "Report p95 latency",
   "A monitoring panel reports the nearest-rank 95th percentile, without interpolation. Sort the observations and choose the smallest value for which at least 95 percent of readings are at or below it. Repeated samples count separately. Do not modify units.",
   "0–100,000 nonnegative integer milliseconds.",
   "A latency in milliseconds, or None for no measurements.",
   "With five requests, rank 4.75 rounds up to 5. The largest observation is therefore selected.",
   "The one-based rank is ceil(95 × n / 100).",
   [
    [
     [
      3,
      1,
      2,
      9,
      4
     ],
     9
    ],
    [
     [
      1,
      2,
      3,
      4,
      5,
      6,
      7,
      8,
      9,
      10,
      11,
      12,
      13,
      14,
      15,
      16,
      17,
      18,
      19,
      20
     ],
     19
    ],
    [
     [],
     null
    ],
    [
     [
      0
     ],
     0
    ],
    [
     [
      3,
      3
     ],
     3
    ]
   ],
   null
  ],
  [
   "dedup",
   "Backend",
   "Medium",
   "Webhook replay window",
   "A webhook consumer accepts an event ID once and suppresses repeats until its cooldown ends. Only an accepted event starts a new cooldown. Each ID has its own clock. At exactly the cooldown boundary the event becomes eligible again. Process simultaneous events in input order.",
   "[events, cooldown]. Up to 10,000 [second, id] pairs in time order. IDs are strings and cooldown is positive.",
   "Zero-based positions of accepted events.",
   "A at second 2 is ignored. B has its own clock. A at second 5 is eligible again.",
   "Remember the latest accepted timestamp for each ID.",
   [
    [
     [
      [
       [
        0,
        "A"
       ],
       [
        2,
        "A"
       ],
       [
        3,
        "B"
       ],
       [
        5,
        "A"
       ]
      ],
      5
     ],
     [
      0,
      2,
      3
     ]
    ],
    [
     [
      [],
      2
     ],
     []
    ],
    [
     [
      [
       [
        1,
        "X"
       ],
       [
        1,
        "X"
       ]
      ],
      1
     ],
     [
      0
     ]
    ],
    [
     [
      [
       [
        1,
        "X"
       ],
       [
        3,
        "X"
       ]
      ],
      2
     ],
     [
      0,
      1
     ]
    ]
   ],
   null
  ],
  [
   "cursor",
   "Backend",
   "Medium",
   "Cursor pagination",
   "An API exposes records with unique numeric IDs. The database returns IDs in no guaranteed order. Return the smallest IDs strictly greater than the incoming cursor, in ascending order, up to the page size. Also indicate whether another matching record remains after this page.",
   "[ids, cursor, size]. Up to 50,000 unique positive IDs, cursor ≥ 0 and size ≥ 1.",
   "A list [page, has_more] where page is a list and has_more is boolean.",
   "After 2 the eligible IDs are 3, 7 and 9. The first two fill the page and 9 remains.",
   "Check for one extra record beyond the page.",
   [
    [
     [
      [
       9,
       2,
       7,
       3
      ],
      2,
      2
     ],
     [
      [
       3,
       7
      ],
      true
     ]
    ],
    [
     [
      [
       1,
       2
      ],
      0,
      2
     ],
     [
      [
       1,
       2
      ],
      false
     ]
    ],
    [
     [
      [],
      0,
      4
     ],
     [
      [],
      false
     ]
    ],
    [
     [
      [
       5
      ],
      5,
      1
     ],
     [
      [],
      false
     ]
    ]
   ],
   null
  ],
  [
   "sessions",
   "Backend",
   "Medium",
   "Sessionize activity",
   "Analytics groups a visitor’s clicks into sessions. A new session starts only when the gap from the previous click is strictly greater than the inactivity limit. A single click has equal start and end times. Preserve chronological order and include all repeated clicks.",
   "[times, limit], up to 50,000 sorted integer timestamps and a nonnegative integer limit.",
   "A list of [first, last, click count] for each session.",
   "A gap of 3 is allowed. The gap from 4 to 9 is too large, so 9 starts a new session.",
   "Compare each time with the end of the active group.",
   [
    [
     [
      [
       1,
       4,
       9
      ],
      3
     ],
     [
      [
       1,
       4,
       2
      ],
      [
       9,
       9,
       1
      ]
     ]
    ],
    [
     [
      [],
      3
     ],
     []
    ],
    [
     [
      [
       2,
       2,
       3
      ],
      0
     ],
     [
      [
       2,
       2,
       2
      ],
      [
       3,
       3,
       1
      ]
     ]
    ],
    [
     [
      [
       1
      ],
      0
     ],
     [
      [
       1,
       1,
       1
      ]
     ]
    ]
   ],
   null
  ],
  [
   "connections",
   "Backend",
   "Hard",
   "Peak open connections",
   "A proxy logs connection start and finish times. A connection is active at its start but not at its finish. When timestamps coincide, release finished sockets before allocating new ones. Compute the smallest pool size that would have served all connections without waiting.",
   "Up to 100,000 [start, finish] pairs with integer start < finish. Input is unsorted.",
   "The maximum number simultaneously active, zero if empty.",
   "The first two overlap. At time 4 one finishes just as another begins, so the peak stays at two.",
   "Sort separate arrival and departure events.",
   [
    [
     [
      [
       1,
       4
      ],
      [
       2,
       5
      ],
      [
       4,
       8
      ]
     ],
     2
    ],
    [
     [],
     0
    ],
    [
     [
      [
       0,
       1
      ],
      [
       1,
       2
      ]
     ],
     1
    ],
    [
     [
      [
       1,
       3
      ],
      [
       1,
       3
      ],
      [
       1,
       3
      ]
     ],
     3
    ]
   ],
   null
  ],
  [
   "dispatch",
   "Backend",
   "Hard",
   "Assign worker slots",
   "Jobs arrive together and must be assigned in queue order. Each job starts on the earliest available worker. If several are free at the same time, use the smallest worker ID. Workers start free at time zero and process one job at a time without interruption.",
   "[worker count, durations]. 1–1,000 workers, up to 50,000 positive integer durations.",
   "One [zero-based worker ID, start time] pair per job.",
   "Worker 0 takes the long job. Worker 1 finishes at time 1 and starts the third job immediately.",
   "Use a min heap of (available time, worker ID).",
   [
    [
     [
      2,
      [
       5,
       1,
       2
      ]
     ],
     [
      [
       0,
       0
      ],
      [
       1,
       0
      ],
      [
       1,
       1
      ]
     ]
    ],
    [
     [
      1,
      [
       2,
       3
      ]
     ],
     [
      [
       0,
       0
      ],
      [
       0,
       2
      ]
     ]
    ],
    [
     [
      3,
      []
     ],
     []
    ],
    [
     [
      2,
      [
       1,
       1,
       1,
       1
      ]
     ],
     [
      [
       0,
       0
      ],
      [
       1,
       0
      ],
      [
       0,
       1
      ],
      [
       1,
       1
      ]
     ]
    ]
   ],
   null
  ],
  [
   "deployment",
   "Backend",
   "Hard",
   "Deployment waves",
   "Each service can be released only after every listed prerequisite completed an earlier wave. Start all eligible services together in each wave and sort their names alphabetically. An empty prerequisite list means the service is ready immediately. If any cycle exists, reject the entire plan.",
   "A dictionary of up to 200 service names to lists of distinct known prerequisite names.",
   "A list of waves, or None for a dependency cycle.",
   "db and ui need nothing and deploy together. api has to wait until db finishes.",
   "Repeatedly remove services whose prerequisites are already deployed.",
   [
    [
     {
      "api": [
       "db"
      ],
      "ui": [],
      "db": []
     },
     [
      [
       "db",
       "ui"
      ],
      [
       "api"
      ]
     ]
    ],
    [
     {
      "a": [
       "a"
      ]
     },
     null
    ],
    [
     {},
     []
    ],
    [
     {
      "b": [
       "a"
      ],
      "a": [],
      "c": [
       "b"
      ]
     },
     [
      [
       "a"
      ],
      [
       "b"
      ],
      [
       "c"
      ]
     ]
    ]
   ],
   null
  ],
  [
   "circuit",
   "Backend",
   "Hard",
   "Circuit breaker simulation",
   "A service opens its circuit after k consecutive attempted failures. Reject all arrivals until the failure time plus cooldown, ignoring their recorded outcomes. The next eligible request starts a fresh failure count. A successful attempted request also resets the count. Process ties in arrival order.",
   "[events, k, cooldown]. Up to 10,000 sorted [second, success boolean] pairs. Times are nonnegative and k and cooldown positive.",
   "Return the zero-based indices of blocked arrivals.",
   "Failures at 0 and 1 block calls before time 6. Only the arrival at 2 falls inside that period.",
   "Track a reopening time separately from the failure streak.",
   [
    [
     [
      [
       [
        0,
        false
       ],
       [
        1,
        false
       ],
       [
        2,
        true
       ],
       [
        6,
        true
       ]
      ],
      2,
      5
     ],
     [
      2
     ]
    ],
    [
     [
      [],
      1,
      2
     ],
     []
    ],
    [
     [
      [
       [
        1,
        false
       ],
       [
        1,
        false
       ],
       [
        2,
        false
       ]
      ],
      1,
      1
     ],
     [
      1
     ]
    ],
    [
     [
      [
       [
        1,
        false
       ],
       [
        2,
        true
       ],
       [
        3,
        false
       ]
      ],
      2,
      3
     ],
     []
    ]
   ],
   null
  ],
  [
   "openq",
   "SQL",
   "Easy",
   "Open ticket queue",
   "An agent needs a work queue of unresolved tickets. Put the highest numeric priority first. Within a priority, show smaller ticket IDs first. A ticket resolved in zero minutes is already closed and must never appear in this queue.",
   "teams(id INTEGER PRIMARY KEY, name TEXT)\ntickets(id INTEGER PRIMARY KEY, team_id INTEGER, priority INTEGER, minutes INTEGER)\nPriority ranges from 1 to 3. NULL minutes means open. Zero means resolved immediately. Each ticket belongs to a known team. Tables may be empty.",
   "Ticket ID, priority.",
   "Only ticket 2 has NULL minutes. Its priority is 1.",
   "NULL is tested with IS NULL.",
   [
    [
     "teams: [[1, \"API\"], [2, \"Web\"], [3, \"Ops\"]]\ntickets: [[1, 1, 3, 10], [2, 1, 1, null], [3, 2, 3, 30], [4, 1, 2, 20], [5, 2, 3, 30]]",
     [
      [
       2,
       1
      ]
     ]
    ],
    [
     "teams: [[1, \"A\"], [2, \"B\"]]\ntickets: [[3, 2, 1, 0], [1, 1, 3, null], [2, 2, 2, null]]",
     [
      [
       1,
       3
      ],
      [
       2,
       2
      ]
     ]
    ],
    [
     "teams: []\ntickets: []",
     []
    ],
    [
     "teams: [[1, \"Solo\"]]\ntickets: []",
     []
    ],
    [
     "teams: [[1, \"One\"], [2, \"Two\"]]\ntickets: [[4, 1, 1, 7], [1, 1, 2, 7], [3, 2, 3, 6], [2, 2, 3, 7]]",
     []
    ]
   ],
   "SELECT id,priority FROM tickets WHERE minutes IS NULL ORDER BY priority DESC,id"
  ],
  [
   "slow",
   "SQL",
   "Easy",
   "Missed response target",
   "The support team promises resolution within 20 minutes. Report closed tickets that took strictly longer than the promise. Show the number of minutes beyond the target rather than the original duration. Order by ticket ID.",
   "teams(id INTEGER PRIMARY KEY, name TEXT)\ntickets(id INTEGER PRIMARY KEY, team_id INTEGER, priority INTEGER, minutes INTEGER)\nPriority ranges from 1 to 3. NULL minutes means open. Zero means resolved immediately. Each ticket belongs to a known team. Tables may be empty.",
   "Ticket ID, minutes late.",
   "Tickets 3 and 5 each exceeded 20 by 10. Ticket 4 met the deadline exactly.",
   "Subtract the threshold after filtering.",
   [
    [
     "teams: [[1, \"API\"], [2, \"Web\"], [3, \"Ops\"]]\ntickets: [[1, 1, 3, 10], [2, 1, 1, null], [3, 2, 3, 30], [4, 1, 2, 20], [5, 2, 3, 30]]",
     [
      [
       3,
       10
      ],
      [
       5,
       10
      ]
     ]
    ],
    [
     "teams: [[1, \"A\"], [2, \"B\"]]\ntickets: [[3, 2, 1, 0], [1, 1, 3, null], [2, 2, 2, null]]",
     []
    ],
    [
     "teams: []\ntickets: []",
     []
    ],
    [
     "teams: [[1, \"Solo\"]]\ntickets: []",
     []
    ],
    [
     "teams: [[1, \"One\"], [2, \"Two\"]]\ntickets: [[4, 1, 1, 7], [1, 1, 2, 7], [3, 2, 3, 6], [2, 2, 3, 7]]",
     []
    ]
   ],
   "SELECT id,minutes-20 FROM tickets WHERE minutes>20 ORDER BY id"
  ],
  [
   "high",
   "SQL",
   "Easy",
   "Urgent workload",
   "Management wants one number for a dashboard widget. Count all tickets at the maximum allowed priority of 3 whether open or resolved. The maximum allowed priority is fixed, even if the highest observed priority is lower. Return zero if none qualify.",
   "teams(id INTEGER PRIMARY KEY, name TEXT)\ntickets(id INTEGER PRIMARY KEY, team_id INTEGER, priority INTEGER, minutes INTEGER)\nPriority ranges from 1 to 3. NULL minutes means open. Zero means resolved immediately. Each ticket belongs to a known team. Tables may be empty.",
   "A single integer in one row.",
   "IDs 1, 3 and 5 have priority 3.",
   "Filter rows before counting.",
   [
    [
     "teams: [[1, \"API\"], [2, \"Web\"], [3, \"Ops\"]]\ntickets: [[1, 1, 3, 10], [2, 1, 1, null], [3, 2, 3, 30], [4, 1, 2, 20], [5, 2, 3, 30]]",
     [
      [
       3
      ]
     ]
    ],
    [
     "teams: [[1, \"A\"], [2, \"B\"]]\ntickets: [[3, 2, 1, 0], [1, 1, 3, null], [2, 2, 2, null]]",
     [
      [
       1
      ]
     ]
    ],
    [
     "teams: []\ntickets: []",
     [
      [
       0
      ]
     ]
    ],
    [
     "teams: [[1, \"Solo\"]]\ntickets: []",
     [
      [
       0
      ]
     ]
    ],
    [
     "teams: [[1, \"One\"], [2, \"Two\"]]\ntickets: [[4, 1, 1, 7], [1, 1, 2, 7], [3, 2, 3, 6], [2, 2, 3, 7]]",
     [
      [
       2
      ]
     ]
    ]
   ],
   "SELECT count(*) FROM tickets WHERE priority=3"
  ],
  [
   "active",
   "SQL",
   "Easy",
   "Teams on duty",
   "Build a directory of teams that have received at least one ticket. Include open and closed work. Each team must appear exactly once regardless of ticket volume. Sort alphabetically by name and use ascending ID to break name ties.",
   "teams(id INTEGER PRIMARY KEY, name TEXT)\ntickets(id INTEGER PRIMARY KEY, team_id INTEGER, priority INTEGER, minutes INTEGER)\nPriority ranges from 1 to 3. NULL minutes means open. Zero means resolved immediately. Each ticket belongs to a known team. Tables may be empty.",
   "Team ID, team name.",
   "API and Web both appear in the ticket table. Ops has no work.",
   "Check for a matching ticket using EXISTS.",
   [
    [
     "teams: [[1, \"API\"], [2, \"Web\"], [3, \"Ops\"]]\ntickets: [[1, 1, 3, 10], [2, 1, 1, null], [3, 2, 3, 30], [4, 1, 2, 20], [5, 2, 3, 30]]",
     [
      [
       1,
       "API"
      ],
      [
       2,
       "Web"
      ]
     ]
    ],
    [
     "teams: [[1, \"A\"], [2, \"B\"]]\ntickets: [[3, 2, 1, 0], [1, 1, 3, null], [2, 2, 2, null]]",
     [
      [
       1,
       "A"
      ],
      [
       2,
       "B"
      ]
     ]
    ],
    [
     "teams: []\ntickets: []",
     []
    ],
    [
     "teams: [[1, \"Solo\"]]\ntickets: []",
     []
    ],
    [
     "teams: [[1, \"One\"], [2, \"Two\"]]\ntickets: [[4, 1, 1, 7], [1, 1, 2, 7], [3, 2, 3, 6], [2, 2, 3, 7]]",
     [
      [
       1,
       "One"
      ],
      [
       2,
       "Two"
      ]
     ]
    ]
   ],
   "SELECT id,name FROM teams t WHERE EXISTS(SELECT 1 FROM tickets WHERE team_id=t.id) ORDER BY name,id"
  ],
  [
   "buckets",
   "SQL",
   "Easy",
   "Resolution bands",
   "Produce a label for every ticket. Use open when minutes is NULL, fast for a closed ticket taking at most 15 minutes, and slow otherwise. Labels must be lowercase. Return all tickets ordered by ascending ticket ID.",
   "teams(id INTEGER PRIMARY KEY, name TEXT)\ntickets(id INTEGER PRIMARY KEY, team_id INTEGER, priority INTEGER, minutes INTEGER)\nPriority ranges from 1 to 3. NULL minutes means open. Zero means resolved immediately. Each ticket belongs to a known team. Tables may be empty.",
   "Ticket ID, label.",
   "Ticket 1 is fast, ticket 2 is open, and the remaining three are slow.",
   "Handle NULL before comparing durations.",
   [
    [
     "teams: [[1, \"API\"], [2, \"Web\"], [3, \"Ops\"]]\ntickets: [[1, 1, 3, 10], [2, 1, 1, null], [3, 2, 3, 30], [4, 1, 2, 20], [5, 2, 3, 30]]",
     [
      [
       1,
       "fast"
      ],
      [
       2,
       "open"
      ],
      [
       3,
       "slow"
      ],
      [
       4,
       "slow"
      ],
      [
       5,
       "slow"
      ]
     ]
    ],
    [
     "teams: [[1, \"A\"], [2, \"B\"]]\ntickets: [[3, 2, 1, 0], [1, 1, 3, null], [2, 2, 2, null]]",
     [
      [
       1,
       "open"
      ],
      [
       2,
       "open"
      ],
      [
       3,
       "fast"
      ]
     ]
    ],
    [
     "teams: []\ntickets: []",
     []
    ],
    [
     "teams: [[1, \"Solo\"]]\ntickets: []",
     []
    ],
    [
     "teams: [[1, \"One\"], [2, \"Two\"]]\ntickets: [[4, 1, 1, 7], [1, 1, 2, 7], [3, 2, 3, 6], [2, 2, 3, 7]]",
     [
      [
       1,
       "fast"
      ],
      [
       2,
       "fast"
      ],
      [
       3,
       "fast"
      ],
      [
       4,
       "fast"
      ]
     ]
    ]
   ],
   "SELECT id,CASE WHEN minutes IS NULL THEN 'open' WHEN minutes<=15 THEN 'fast' ELSE 'slow' END FROM tickets ORDER BY id"
  ],
  [
   "average",
   "SQL",
   "Medium",
   "Mean resolution time",
   "Compare teams using their mean resolution time for closed tickets. Do not treat open cases as zero. Include teams with no closed tickets and keep their mean NULL. Round to two decimal places and sort by team ID.",
   "teams(id INTEGER PRIMARY KEY, name TEXT)\ntickets(id INTEGER PRIMARY KEY, team_id INTEGER, priority INTEGER, minutes INTEGER)\nPriority ranges from 1 to 3. NULL minutes means open. Zero means resolved immediately. Each ticket belongs to a known team. Tables may be empty.",
   "Team ID, rounded mean minutes.",
   "API averages 10 and 20 to get 15. Web averages 30. Ops has no average.",
   "AVG skips NULL inputs. Start with teams.",
   [
    [
     "teams: [[1, \"API\"], [2, \"Web\"], [3, \"Ops\"]]\ntickets: [[1, 1, 3, 10], [2, 1, 1, null], [3, 2, 3, 30], [4, 1, 2, 20], [5, 2, 3, 30]]",
     [
      [
       1,
       15.0
      ],
      [
       2,
       30.0
      ],
      [
       3,
       null
      ]
     ]
    ],
    [
     "teams: [[1, \"A\"], [2, \"B\"]]\ntickets: [[3, 2, 1, 0], [1, 1, 3, null], [2, 2, 2, null]]",
     [
      [
       1,
       null
      ],
      [
       2,
       0.0
      ]
     ]
    ],
    [
     "teams: []\ntickets: []",
     []
    ],
    [
     "teams: [[1, \"Solo\"]]\ntickets: []",
     [
      [
       1,
       null
      ]
     ]
    ],
    [
     "teams: [[1, \"One\"], [2, \"Two\"]]\ntickets: [[4, 1, 1, 7], [1, 1, 2, 7], [3, 2, 3, 6], [2, 2, 3, 7]]",
     [
      [
       1,
       7.0
      ],
      [
       2,
       6.5
      ]
     ]
    ]
   ],
   "SELECT t.id,round(avg(minutes),2) FROM teams t LEFT JOIN tickets x ON t.id=x.team_id GROUP BY t.id ORDER BY t.id"
  ],
  [
   "quiet",
   "SQL",
   "Medium",
   "Find idle teams",
   "An operations lead needs spare capacity. Find teams with no tickets at all, including teams that have never received work. A team with only resolved tickets is not idle for this report. Return results in ascending team ID order.",
   "teams(id INTEGER PRIMARY KEY, name TEXT)\ntickets(id INTEGER PRIMARY KEY, team_id INTEGER, priority INTEGER, minutes INTEGER)\nPriority ranges from 1 to 3. NULL minutes means open. Zero means resolved immediately. Each ticket belongs to a known team. Tables may be empty.",
   "Team ID, name.",
   "Only Ops lacks a matching ticket.",
   "Use an anti-join or NOT EXISTS.",
   [
    [
     "teams: [[1, \"API\"], [2, \"Web\"], [3, \"Ops\"]]\ntickets: [[1, 1, 3, 10], [2, 1, 1, null], [3, 2, 3, 30], [4, 1, 2, 20], [5, 2, 3, 30]]",
     [
      [
       3,
       "Ops"
      ]
     ]
    ],
    [
     "teams: [[1, \"A\"], [2, \"B\"]]\ntickets: [[3, 2, 1, 0], [1, 1, 3, null], [2, 2, 2, null]]",
     []
    ],
    [
     "teams: []\ntickets: []",
     []
    ],
    [
     "teams: [[1, \"Solo\"]]\ntickets: []",
     [
      [
       1,
       "Solo"
      ]
     ]
    ],
    [
     "teams: [[1, \"One\"], [2, \"Two\"]]\ntickets: [[4, 1, 1, 7], [1, 1, 2, 7], [3, 2, 3, 6], [2, 2, 3, 7]]",
     []
    ]
   ],
   "SELECT id,name FROM teams t WHERE NOT EXISTS(SELECT 1 FROM tickets WHERE team_id=t.id) ORDER BY id"
  ],
  [
   "repeat",
   "SQL",
   "Medium",
   "Repeat urgent incidents",
   "Flag teams with at least two priority 3 tickets. Count every such ticket, including unresolved incidents. Sort by urgent count descending and team ID ascending for ties. Teams below the threshold should be omitted rather than shown with zero.",
   "teams(id INTEGER PRIMARY KEY, name TEXT)\ntickets(id INTEGER PRIMARY KEY, team_id INTEGER, priority INTEGER, minutes INTEGER)\nPriority ranges from 1 to 3. NULL minutes means open. Zero means resolved immediately. Each ticket belongs to a known team. Tables may be empty.",
   "Team ID, urgent count.",
   "Web has two urgent tickets while API has only one.",
   "Use HAVING to filter grouped rows.",
   [
    [
     "teams: [[1, \"API\"], [2, \"Web\"], [3, \"Ops\"]]\ntickets: [[1, 1, 3, 10], [2, 1, 1, null], [3, 2, 3, 30], [4, 1, 2, 20], [5, 2, 3, 30]]",
     [
      [
       2,
       2
      ]
     ]
    ],
    [
     "teams: [[1, \"A\"], [2, \"B\"]]\ntickets: [[3, 2, 1, 0], [1, 1, 3, null], [2, 2, 2, null]]",
     []
    ],
    [
     "teams: []\ntickets: []",
     []
    ],
    [
     "teams: [[1, \"Solo\"]]\ntickets: []",
     []
    ],
    [
     "teams: [[1, \"One\"], [2, \"Two\"]]\ntickets: [[4, 1, 1, 7], [1, 1, 2, 7], [3, 2, 3, 6], [2, 2, 3, 7]]",
     [
      [
       2,
       2
      ]
     ]
    ]
   ],
   "SELECT team_id,count(*) FROM tickets WHERE priority=3 GROUP BY team_id HAVING count(*)>=2 ORDER BY 2 DESC,1"
  ],
  [
   "backlog",
   "SQL",
   "Medium",
   "Team workload breakdown",
   "The dashboard needs a row for every team showing both open and closed ticket counts. A team with no tickets must have two zeros. Be careful that the placeholder row created by an outer join does not look like an open ticket. Sort by team ID.",
   "teams(id INTEGER PRIMARY KEY, name TEXT)\ntickets(id INTEGER PRIMARY KEY, team_id INTEGER, priority INTEGER, minutes INTEGER)\nPriority ranges from 1 to 3. NULL minutes means open. Zero means resolved immediately. Each ticket belongs to a known team. Tables may be empty.",
   "Team ID, open count, closed count.",
   "API has one open and two closed. Web has two closed and Ops has neither.",
   "Count real ticket IDs separately from non-NULL durations.",
   [
    [
     "teams: [[1, \"API\"], [2, \"Web\"], [3, \"Ops\"]]\ntickets: [[1, 1, 3, 10], [2, 1, 1, null], [3, 2, 3, 30], [4, 1, 2, 20], [5, 2, 3, 30]]",
     [
      [
       1,
       1,
       2
      ],
      [
       2,
       0,
       2
      ],
      [
       3,
       0,
       0
      ]
     ]
    ],
    [
     "teams: [[1, \"A\"], [2, \"B\"]]\ntickets: [[3, 2, 1, 0], [1, 1, 3, null], [2, 2, 2, null]]",
     [
      [
       1,
       1,
       0
      ],
      [
       2,
       1,
       1
      ]
     ]
    ],
    [
     "teams: []\ntickets: []",
     []
    ],
    [
     "teams: [[1, \"Solo\"]]\ntickets: []",
     [
      [
       1,
       0,
       0
      ]
     ]
    ],
    [
     "teams: [[1, \"One\"], [2, \"Two\"]]\ntickets: [[4, 1, 1, 7], [1, 1, 2, 7], [3, 2, 3, 6], [2, 2, 3, 7]]",
     [
      [
       1,
       0,
       2
      ],
      [
       2,
       0,
       2
      ]
     ]
    ]
   ],
   "SELECT t.id,count(x.id)-count(minutes),count(minutes) FROM teams t LEFT JOIN tickets x ON x.team_id=t.id GROUP BY t.id ORDER BY t.id"
  ],
  [
   "above",
   "SQL",
   "Medium",
   "Slower than the team average",
   "An analyst reviews unusually long cases within each team. Return closed tickets whose duration strictly exceeds the arithmetic mean of all closed tickets for the same team, including the ticket being checked. Ignore open cases and order by ticket ID.",
   "teams(id INTEGER PRIMARY KEY, name TEXT)\ntickets(id INTEGER PRIMARY KEY, team_id INTEGER, priority INTEGER, minutes INTEGER)\nPriority ranges from 1 to 3. NULL minutes means open. Zero means resolved immediately. Each ticket belongs to a known team. Tables may be empty.",
   "Ticket ID, team ID, minutes.",
   "API has a mean of 15, so ticket 4 qualifies. Both Web records equal their mean.",
   "Use a correlated average for each team.",
   [
    [
     "teams: [[1, \"API\"], [2, \"Web\"], [3, \"Ops\"]]\ntickets: [[1, 1, 3, 10], [2, 1, 1, null], [3, 2, 3, 30], [4, 1, 2, 20], [5, 2, 3, 30]]",
     [
      [
       4,
       1,
       20
      ]
     ]
    ],
    [
     "teams: [[1, \"A\"], [2, \"B\"]]\ntickets: [[3, 2, 1, 0], [1, 1, 3, null], [2, 2, 2, null]]",
     []
    ],
    [
     "teams: []\ntickets: []",
     []
    ],
    [
     "teams: [[1, \"Solo\"]]\ntickets: []",
     []
    ],
    [
     "teams: [[1, \"One\"], [2, \"Two\"]]\ntickets: [[4, 1, 1, 7], [1, 1, 2, 7], [3, 2, 3, 6], [2, 2, 3, 7]]",
     [
      [
       2,
       2,
       7
      ]
     ]
    ]
   ],
   "SELECT id,team_id,minutes FROM tickets a WHERE minutes>(SELECT avg(minutes) FROM tickets WHERE team_id=a.team_id) ORDER BY id"
  ],
  [
   "ranks",
   "SQL",
   "Hard",
   "Rank the resolution times",
   "For each team, rank closed tickets from fastest to slowest. Equal durations share a rank and the next distinct duration takes the next integer without gaps. Exclude open tickets before ranking. Sort by team ID, rank and then ticket ID.",
   "teams(id INTEGER PRIMARY KEY, name TEXT)\ntickets(id INTEGER PRIMARY KEY, team_id INTEGER, priority INTEGER, minutes INTEGER)\nPriority ranges from 1 to 3. NULL minutes means open. Zero means resolved immediately. Each ticket belongs to a known team. Tables may be empty.",
   "Team ID, ticket ID, dense rank.",
   "Both Web tickets take 30 minutes and share rank 1. API has two different durations.",
   "Avoid adding ID inside the ranking window.",
   [
    [
     "teams: [[1, \"API\"], [2, \"Web\"], [3, \"Ops\"]]\ntickets: [[1, 1, 3, 10], [2, 1, 1, null], [3, 2, 3, 30], [4, 1, 2, 20], [5, 2, 3, 30]]",
     [
      [
       1,
       1,
       1
      ],
      [
       1,
       4,
       2
      ],
      [
       2,
       3,
       1
      ],
      [
       2,
       5,
       1
      ]
     ]
    ],
    [
     "teams: [[1, \"A\"], [2, \"B\"]]\ntickets: [[3, 2, 1, 0], [1, 1, 3, null], [2, 2, 2, null]]",
     [
      [
       2,
       3,
       1
      ]
     ]
    ],
    [
     "teams: []\ntickets: []",
     []
    ],
    [
     "teams: [[1, \"Solo\"]]\ntickets: []",
     []
    ],
    [
     "teams: [[1, \"One\"], [2, \"Two\"]]\ntickets: [[4, 1, 1, 7], [1, 1, 2, 7], [3, 2, 3, 6], [2, 2, 3, 7]]",
     [
      [
       1,
       1,
       1
      ],
      [
       1,
       4,
       1
      ],
      [
       2,
       3,
       1
      ],
      [
       2,
       2,
       2
      ]
     ]
    ]
   ],
   "SELECT team_id,id,dense_rank() OVER(PARTITION BY team_id ORDER BY minutes) FROM tickets WHERE minutes IS NOT NULL ORDER BY 1,3,2"
  ],
  [
   "previous",
   "SQL",
   "Hard",
   "Change from the last resolution",
   "Within each team, treat increasing ticket ID as chronological order. Compare each closed ticket with the preceding closed ticket and return the signed difference in minutes, current minus previous. Leave the first difference NULL. Sort by team ID then ticket ID.",
   "teams(id INTEGER PRIMARY KEY, name TEXT)\ntickets(id INTEGER PRIMARY KEY, team_id INTEGER, priority INTEGER, minutes INTEGER)\nPriority ranges from 1 to 3. NULL minutes means open. Zero means resolved immediately. Each ticket belongs to a known team. Tables may be empty.",
   "Team ID, ticket ID, signed difference.",
   "For API, ticket 4 follows ticket 1 among closed cases and adds 10 minutes. Web’s difference is zero.",
   "Filter before applying LAG.",
   [
    [
     "teams: [[1, \"API\"], [2, \"Web\"], [3, \"Ops\"]]\ntickets: [[1, 1, 3, 10], [2, 1, 1, null], [3, 2, 3, 30], [4, 1, 2, 20], [5, 2, 3, 30]]",
     [
      [
       1,
       1,
       null
      ],
      [
       1,
       4,
       10
      ],
      [
       2,
       3,
       null
      ],
      [
       2,
       5,
       0
      ]
     ]
    ],
    [
     "teams: [[1, \"A\"], [2, \"B\"]]\ntickets: [[3, 2, 1, 0], [1, 1, 3, null], [2, 2, 2, null]]",
     [
      [
       2,
       3,
       null
      ]
     ]
    ],
    [
     "teams: []\ntickets: []",
     []
    ],
    [
     "teams: [[1, \"Solo\"]]\ntickets: []",
     []
    ],
    [
     "teams: [[1, \"One\"], [2, \"Two\"]]\ntickets: [[4, 1, 1, 7], [1, 1, 2, 7], [3, 2, 3, 6], [2, 2, 3, 7]]",
     [
      [
       1,
       1,
       null
      ],
      [
       1,
       4,
       0
      ],
      [
       2,
       2,
       null
      ],
      [
       2,
       3,
       -1
      ]
     ]
    ]
   ],
   "SELECT team_id,id,minutes-lag(minutes) OVER(PARTITION BY team_id ORDER BY id) FROM tickets WHERE minutes IS NOT NULL ORDER BY 1,2"
  ],
  [
   "second",
   "SQL",
   "Hard",
   "Second longest resolution",
   "For each team find its second largest distinct closed duration. Return every ticket tied for that duration. A team with fewer than two distinct completed durations contributes no row. Sort by team ID and then by ticket ID.",
   "teams(id INTEGER PRIMARY KEY, name TEXT)\ntickets(id INTEGER PRIMARY KEY, team_id INTEGER, priority INTEGER, minutes INTEGER)\nPriority ranges from 1 to 3. NULL minutes means open. Zero means resolved immediately. Each ticket belongs to a known team. Tables may be empty.",
   "Team ID, ticket ID, duration.",
   "API’s second longest time is 10. Web has only one distinct time despite two tickets.",
   "Rank distinct durations in descending order in a CTE.",
   [
    [
     "teams: [[1, \"API\"], [2, \"Web\"], [3, \"Ops\"]]\ntickets: [[1, 1, 3, 10], [2, 1, 1, null], [3, 2, 3, 30], [4, 1, 2, 20], [5, 2, 3, 30]]",
     [
      [
       1,
       1,
       10
      ]
     ]
    ],
    [
     "teams: [[1, \"A\"], [2, \"B\"]]\ntickets: [[3, 2, 1, 0], [1, 1, 3, null], [2, 2, 2, null]]",
     []
    ],
    [
     "teams: []\ntickets: []",
     []
    ],
    [
     "teams: [[1, \"Solo\"]]\ntickets: []",
     []
    ],
    [
     "teams: [[1, \"One\"], [2, \"Two\"]]\ntickets: [[4, 1, 1, 7], [1, 1, 2, 7], [3, 2, 3, 6], [2, 2, 3, 7]]",
     [
      [
       2,
       3,
       6
      ]
     ]
    ]
   ],
   "WITH r AS (SELECT team_id,id,minutes,dense_rank() OVER(PARTITION BY team_id ORDER BY minutes DESC) n FROM tickets WHERE minutes IS NOT NULL) SELECT team_id,id,minutes FROM r WHERE n=2 ORDER BY 1,2"
  ],
  [
   "share",
   "SQL",
   "Hard",
   "Workload share by team",
   "Calculate the percentage of all closed resolution minutes contributed by each team. Include teams with no completed work. If the entire organization logged zero minutes, every share is zero. Use decimal arithmetic and round the percentage to two places. Sort by team ID.",
   "teams(id INTEGER PRIMARY KEY, name TEXT)\ntickets(id INTEGER PRIMARY KEY, team_id INTEGER, priority INTEGER, minutes INTEGER)\nPriority ranges from 1 to 3. NULL minutes means open. Zero means resolved immediately. Each ticket belongs to a known team. Tables may be empty.",
   "Team ID, percentage in the range 0 to 100.",
   "API contributed 30 of 90 minutes, or 33.33 percent. Web supplied 66.67 percent and Ops zero.",
   "Aggregate by team, then use a window sum across the totals.",
   [
    [
     "teams: [[1, \"API\"], [2, \"Web\"], [3, \"Ops\"]]\ntickets: [[1, 1, 3, 10], [2, 1, 1, null], [3, 2, 3, 30], [4, 1, 2, 20], [5, 2, 3, 30]]",
     [
      [
       1,
       33.33
      ],
      [
       2,
       66.67
      ],
      [
       3,
       0.0
      ]
     ]
    ],
    [
     "teams: [[1, \"A\"], [2, \"B\"]]\ntickets: [[3, 2, 1, 0], [1, 1, 3, null], [2, 2, 2, null]]",
     [
      [
       1,
       0
      ],
      [
       2,
       0
      ]
     ]
    ],
    [
     "teams: []\ntickets: []",
     []
    ],
    [
     "teams: [[1, \"Solo\"]]\ntickets: []",
     [
      [
       1,
       0
      ]
     ]
    ],
    [
     "teams: [[1, \"One\"], [2, \"Two\"]]\ntickets: [[4, 1, 1, 7], [1, 1, 2, 7], [3, 2, 3, 6], [2, 2, 3, 7]]",
     [
      [
       1,
       51.85
      ],
      [
       2,
       48.15
      ]
     ]
    ]
   ],
   "WITH t AS (SELECT teams.id,coalesce(sum(minutes),0) n FROM teams LEFT JOIN tickets ON team_id=teams.id GROUP BY teams.id) SELECT id,coalesce(round(100.0*n/nullif(sum(n) OVER(),0),2),0) FROM t ORDER BY id"
  ]
 ]
];
