window.arcade.javascript = {
  "name": "Event Loop Simulator",
  "project": "Build a live departures board. Show a pending state, recover from a failed update and handle two quick refreshes.",
  "link": "../projects/#live-status-board",
  "rounds": [
    {
      "topic": "First in line",
      "goal": "Predict the order. log prints instantly.",
      "example": "setTimeout(()=>log('A'),0)\nlog('B')",
      "choices": [
        [
          "B A",
          "The current stack clears before the timer runs."
        ],
        [
          "A B",
          "Zero delay still queues a task."
        ],
        [
          "B only",
          "The callback still runs later."
        ]
      ],
      "correct": 0,
      "trace": [
        "Queue timer A",
        "Print B",
        "Print A"
      ]
    },
    {
      "topic": "Jump the queue",
      "goal": "Choose the console order.",
      "example": "setTimeout(()=>log('T'),0)\nPromise.resolve().then(()=>log('P'))\nlog('S')",
      "choices": [
        [
          "S P T",
          "The stack prints S. Promise microtasks drain before timers."
        ],
        [
          "P S T",
          "The promise handler waits for the stack."
        ],
        [
          "S T P",
          "Timer registration order cannot override the microtask checkpoint."
        ]
      ],
      "correct": 0,
      "trace": [
        "Stack prints S",
        "Microtask prints P",
        "Timer prints T"
      ]
    },
    {
      "topic": "Nested work",
      "goal": "Which label appears last?",
      "example": "queueMicrotask(()=>{log('A'); queueMicrotask(()=>log('B'))})\nsetTimeout(()=>log('C'),0)",
      "choices": [
        [
          "C",
          "The microtask queue drains A then B before C."
        ],
        [
          "A",
          "A schedules B and therefore precedes it."
        ],
        [
          "B",
          "New microtasks still run before the next timer."
        ]
      ],
      "correct": 0,
      "trace": [
        "Microtask A queues B",
        "Microtask B runs",
        "Timer C runs"
      ]
    },
    {
      "topic": "Pause a function",
      "goal": "Predict the order.",
      "example": "async function load(){log(1); await 0; log(2)}\nload(); log(3)",
      "choices": [
        [
          "1 3 2",
          "The caller prints 3 before load resumes."
        ],
        [
          "1 2 3",
          "Even awaiting zero yields control."
        ],
        [
          "3 1 2",
          "The async function starts synchronously."
        ]
      ],
      "correct": 0,
      "trace": [
        "Print 1 and pause",
        "Caller prints 3",
        "Resume and print 2"
      ]
    }
  ]
};
