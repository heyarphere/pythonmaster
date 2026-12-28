window.arcade.css = {
  "name": "Design Detective",
  "project": "Build an accessible ticket card with narrow and wide layouts. Include keyboard navigation and before/after screenshots.",
  "link": "../projects/#task-board",
  "rounds": [
    {
      "topic": "Fit the poster",
      "goal": "Shrink a large image without stretching small ones.",
      "example": "Card 280px · poster 900px",
      "choices": [
        [
          "max-width:100%",
          "Width is capped by the card at 280px."
        ],
        [
          "width:900px",
          "A fixed width overflows by 620px."
        ],
        [
          "min-width:100%",
          "A minimum does not limit growth."
        ]
      ],
      "correct": 0,
      "trace": [
        "900px poster",
        "280px available",
        "280px rendered"
      ]
    },
    {
      "topic": "Centre a ticket",
      "goal": "Centre one child horizontally in a flex row.",
      "example": "[ ticket · · ] → [ · ticket · ]",
      "choices": [
        [
          "justify-content:center",
          "The main axis of this row runs horizontally."
        ],
        [
          "align-items:center",
          "That moves the item vertically in a row."
        ],
        [
          "text-align:center",
          "This centres inline text rather than the flex item."
        ]
      ],
      "correct": 0,
      "trace": [
        "Free space left",
        "Ticket centred",
        "Equal space right"
      ]
    },
    {
      "topic": "Split the grid",
      "goal": "Make two equal columns after allowing for a gap.",
      "example": "620px − 20px gap = 600px",
      "choices": [
        [
          "repeat(2,minmax(0,1fr))",
          "Each fraction receives 300px."
        ],
        [
          "50% 50%",
          "The two columns consume 620px before the gap."
        ],
        [
          "1fr 2fr",
          "That gives 200px and 400px."
        ]
      ],
      "correct": 0,
      "trace": [
        "620px available",
        "Subtract 20px",
        "300px + 300px"
      ]
    },
    {
      "topic": "Show focus",
      "goal": "Apply a visible ring as a student tabs to Buy.",
      "example": "Tab → Buy → outline",
      "choices": [
        [
          ":focus-visible",
          "Use a contrasting outline when the browser indicates focus."
        ],
        [
          ":hover",
          "Keyboard users may never point at the button."
        ],
        [
          ":active",
          "This indicates activation rather than persistent focus."
        ]
      ],
      "correct": 0,
      "trace": [
        "Press Tab",
        "Buy receives focus",
        "Ring appears"
      ]
    }
  ]
};
