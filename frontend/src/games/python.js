window.arcade.python = {
  "name": "Code Quest",
  "project": "Build a command-line expense tracker. Validate entries, total by category and test an empty ledger.",
  "link": "../projects/#expense-tracker-cli",
  "rounds": [
    {
      "topic": "Move the rover",
      "goal": "Each loop adds two metres. Where does the rover stop?",
      "example": "x = 0\nfor i in range(3):\n    x += 2",
      "choices": [
        [
          "6",
          "Three moves visit positions 2, 4 and 6."
        ],
        [
          "4",
          "Index zero also triggers a move."
        ],
        [
          "8",
          "The stop value 3 is excluded."
        ]
      ],
      "correct": 0,
      "trace": [
        "Start at 0",
        "Move to 2",
        "Move to 4",
        "Stop at 6"
      ]
    },
    {
      "topic": "Collect batteries",
      "goal": "Which cells remain?",
      "example": "cells = [1, 4, 2, 6]\nkept = [n for n in cells if n >= 4]",
      "choices": [
        [
          "[4, 6]",
          "The comparison keeps four and larger values."
        ],
        [
          "[6]",
          "The equals sign includes four."
        ],
        [
          "[1, 2]",
          "Those values are below the threshold."
        ]
      ],
      "correct": 0,
      "trace": [
        "Skip 1",
        "Keep 4",
        "Skip 2",
        "Keep 6"
      ]
    },
    {
      "topic": "Count rocks",
      "goal": "What is the final red count?",
      "example": "bag = {}\nfor rock in ['red','blue','red']:\n    bag[rock] = bag.get(rock, 0) + 1",
      "choices": [
        [
          "2",
          "Red starts at zero and increments twice."
        ],
        [
          "3",
          "Blue has a separate entry."
        ],
        [
          "1",
          "get reads the previous count on the second visit."
        ]
      ],
      "correct": 0,
      "trace": [
        "red = 1",
        "blue = 1",
        "red = 2"
      ]
    },
    {
      "topic": "Send a reading",
      "goal": "Predict the printed value.",
      "example": "def charge(n):\n    return min(100, n + 15)\nprint(charge(94))",
      "choices": [
        [
          "100",
          "The sum is 109. min applies the ceiling of 100."
        ],
        [
          "109",
          "The smaller argument is returned."
        ],
        [
          "94",
          "That is the starting value."
        ]
      ],
      "correct": 0,
      "trace": [
        "94 + 15",
        "109 exceeds 100",
        "Return 100"
      ]
    }
  ]
};
