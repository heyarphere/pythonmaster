window.arcade.backend = {
  "name": "Server Commander",
  "project": "Build a library API. Validate requests, check ownership and write a test for a missing book.",
  "link": "../projects/#library-api",
  "rounds": [
    {
      "topic": "Pick a route",
      "goal": "Read a book without requesting a change.",
      "example": "Client → /books/7 → API",
      "choices": [
        [
          "GET",
          "GET requests a representation of a resource."
        ],
        [
          "DELETE",
          "DELETE requests removal."
        ],
        [
          "PATCH",
          "PATCH requests a partial change."
        ]
      ],
      "correct": 0,
      "trace": [
        "GET /books/7",
        "Look up book 7",
        "Return book if available"
      ]
    },
    {
      "topic": "Validate input",
      "goal": "What does default FastAPI validation return when pages must be an integer?",
      "example": "POST /books\n{ \"pages\": \"many\" }",
      "choices": [
        [
          "422",
          "Validation rejects this body before the handler runs."
        ],
        [
          "201",
          "Creation needs valid data."
        ],
        [
          "500",
          "A type mismatch is a client input error."
        ]
      ],
      "correct": 0,
      "trace": [
        "Read pages",
        "Cannot parse integer",
        "Respond 422"
      ]
    },
    {
      "topic": "Protect a draft",
      "goal": "An authenticated user lacks edit permission. The API acknowledges this draft exists. Choose a refusal status.",
      "example": "Identity confirmed → permission missing",
      "choices": [
        [
          "403",
          "Forbidden expresses refusal after identifying the user."
        ],
        [
          "401",
          "This requests authentication credentials."
        ],
        [
          "200",
          "Success would incorrectly report an accepted edit."
        ]
      ],
      "correct": 0,
      "trace": [
        "Identity confirmed",
        "Permission denied",
        "Respond 403"
      ]
    },
    {
      "topic": "Last seat",
      "goal": "What enforces a single reservation when two clients race?",
      "example": "Same show → same seat → concurrent writes",
      "choices": [
        [
          "Unique constraint on (show, seat)",
          "The database rejects duplicate pairs. Handle the conflict gracefully."
        ],
        [
          "Check availability in JavaScript",
          "Both clients could see the same stale availability."
        ],
        [
          "Disable the button",
          "That cannot coordinate different clients."
        ]
      ],
      "correct": 0,
      "trace": [
        "First insert wins",
        "Second pair conflicts",
        "One seat reserved"
      ]
    }
  ]
};
