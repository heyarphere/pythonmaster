window.arcade.sql = {
  "name": "Database Detective",
  "project": "Design an order database. Include a customer without orders, a repeat customer and a report showing zero counts.",
  "link": "../projects/#order-database",
  "rounds": [
    {
      "topic": "Find the witness",
      "goal": "Which name does this return?",
      "example": "guests(id, name) → (1,Ava) (2,Noor) (3,Kai)\nSELECT name FROM guests WHERE id = 2",
      "choices": [
        [
          "Noor",
          "Only Noor has ID 2."
        ],
        [
          "Ava",
          "Ava has ID 1."
        ],
        [
          "All three",
          "WHERE removes nonmatching rows."
        ]
      ],
      "correct": 0,
      "trace": [
        "Read three rows",
        "Keep id = 2",
        "Return Noor"
      ]
    },
    {
      "topic": "Trace the orders",
      "goal": "How many rows does an INNER JOIN on guests.id = orders.guest produce?",
      "example": "guests.id     1, 2, 3\norders.guest  1, 1, 2",
      "choices": [
        [
          "3",
          "Guest 1 matches twice and guest 2 once."
        ],
        [
          "2",
          "Two guests match but one has two orders."
        ],
        [
          "4",
          "That would include the unmatched guest with a LEFT JOIN."
        ]
      ],
      "correct": 0,
      "trace": [
        "Guest 1 → two rows",
        "Guest 2 → one row",
        "Guest 3 → zero rows",
        "Total = 3"
      ]
    },
    {
      "topic": "Keep everyone",
      "goal": "Choose a join that keeps guests without orders.",
      "example": "FROM guests g … orders o ON g.id = o.guest",
      "choices": [
        [
          "LEFT JOIN",
          "Every guest remains. Missing order fields become NULL."
        ],
        [
          "INNER JOIN",
          "Only matches survive."
        ],
        [
          "CROSS JOIN",
          "That pairs each guest with every order."
        ]
      ],
      "correct": 0,
      "trace": [
        "Guest 3 exists",
        "No matching order",
        "Keep guest 3 with NULL"
      ]
    },
    {
      "topic": "Count zero",
      "goal": "After a LEFT JOIN grouped by guest, which count gives zero for this guest?",
      "example": "Unmatched row → g.id = 3, o.id = NULL",
      "choices": [
        [
          "COUNT(o.id)",
          "COUNT(column) skips NULL."
        ],
        [
          "COUNT(*)",
          "The placeholder row counts as one."
        ],
        [
          "COUNT(g.id)",
          "The guest ID is present."
        ]
      ],
      "correct": 0,
      "trace": [
        "Read NULL",
        "Skip NULL",
        "Count = 0"
      ]
    }
  ]
};
