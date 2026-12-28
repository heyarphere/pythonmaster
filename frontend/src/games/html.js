window.arcade.html = {
  "name": "Orbit Fest",
  "project": "Build the full festival page. Give it a schedule, a booking form and a keyboard-friendly FAQ. Test it without images.",
  "link": "../technologies/html/#build-8",
  "rounds": [
    {
      "topic": "Name the festival",
      "goal": "Set the browser tab title inside head. Keep the visible heading in body.",
      "example": "<head> … </head>",
      "choices": [
        [
          "<h1>Orbit Fest</h1>",
          "A heading belongs in the body. It labels visible content."
        ],
        [
          "<title>Orbit Fest</title>",
          "The browser can now label the tab and bookmark."
        ],
        [
          "<header>Orbit Fest</header>",
          "A header groups visible introductory content."
        ]
      ],
      "correct": 1,
      "lesson": "1-1",
      "trace": [
        "Open the document head",
        "Read the title",
        "Tab shows Orbit Fest"
      ]
    },
    {
      "topic": "Connect the schedule",
      "goal": "The schedule heading has id=\"shows\". Which link jumps to it on this page?",
      "example": "<h2 id=\"shows\">Schedule</h2>",
      "choices": [
        [
          "<a href=\"#shows\">Shows</a>",
          "The hash points to the matching ID on this page."
        ],
        [
          "<a href=\"shows\">Shows</a>",
          "Without # the browser resolves a relative URL."
        ],
        [
          "<a id=\"shows\">Shows</a>",
          "This duplicates the target ID and gives the link no destination."
        ]
      ],
      "correct": 0,
      "lesson": "2-2",
      "trace": [
        "Select Shows",
        "Find id=\"shows\"",
        "Scroll to Schedule"
      ]
    },
    {
      "topic": "Rescue the poster",
      "goal": "The poster is the only place showing the event time and venue. Make that information available without the image.",
      "example": "Poster reads “6 pm · Hall B”",
      "choices": [
        [
          "alt=\"\"",
          "Empty alternative text hides useful information here. Reserve it for decorative images."
        ],
        [
          "alt=\"Event poster\"",
          "The reader still needs the time and venue."
        ],
        [
          "alt=\"Orbit Fest, 6 pm, Hall B\"",
          "The essential event details survive even if the image cannot load."
        ]
      ],
      "correct": 2,
      "lesson": "3-3",
      "trace": [
        "Image unavailable",
        "Read alt text",
        "6 pm · Hall B"
      ]
    },
    {
      "topic": "Collect a seat",
      "goal": "The form must send seat=B7. Add one attribute to the input.",
      "example": "<input id=\"spot\" value=\"B7\">",
      "choices": [
        [
          "placeholder=\"seat\"",
          "A placeholder is a temporary hint. It does not name the submitted field."
        ],
        [
          "name=\"seat\"",
          "Name supplies the key and value supplies B7."
        ],
        [
          "class=\"seat\"",
          "A class helps select elements for styling. It does not set a form key."
        ]
      ],
      "correct": 1,
      "lesson": "4-2",
      "trace": [
        "Read field name",
        "Read field value",
        "seat=B7"
      ]
    },
    {
      "topic": "Stop accidental booking",
      "goal": "A Preview button sits inside the booking form. It must never submit the form.",
      "example": "<button …>Preview</button>",
      "choices": [
        [
          "type=\"button\"",
          "This ordinary button leaves submission to the Book button."
        ],
        [
          "type=\"reset\"",
          "Reset would discard the attendee’s changes."
        ],
        [
          "type=\"submit\"",
          "Submit requests form submission before the attendee is ready."
        ]
      ],
      "correct": 0,
      "lesson": "5-3",
      "trace": [
        "Click Preview",
        "Ordinary button",
        "No form submission"
      ]
    },
    {
      "topic": "Introduce a guest",
      "goal": "An English programme includes a Japanese greeting. Mark only the greeting as Japanese.",
      "example": "<span …>こんにちは</span>",
      "choices": [
        [
          "dir=\"rtl\"",
          "Direction controls text layout. It does not specify pronunciation."
        ],
        [
          "lang=\"en\"",
          "English is already the surrounding language."
        ],
        [
          "lang=\"ja\"",
          "A language change helps speech software choose appropriate pronunciation."
        ]
      ],
      "correct": 2,
      "lesson": "6-3",
      "trace": [
        "Read English",
        "Enter lang=\"ja\"",
        "Use Japanese pronunciation"
      ]
    },
    {
      "topic": "Reveal the venue rules",
      "goal": "Give a native collapsed details panel its visible toggle label.",
      "example": "<details> … <p>No glass</p></details>",
      "choices": [
        [
          "<summary>Venue rules</summary>",
          "The first summary gives the disclosure its keyboard-operable label."
        ],
        [
          "<strong>Venue rules</strong>",
          "Strong adds importance but does not label the native toggle."
        ],
        [
          "<caption>Venue rules</caption>",
          "Caption names a table. This is a disclosure."
        ]
      ],
      "correct": 0,
      "lesson": "7-1",
      "trace": [
        "Activate summary",
        "Disclosure expands",
        "No glass"
      ]
    },
    {
      "topic": "Caption the livestream",
      "goal": "A prerecorded video needs synchronised English dialogue and sound cues. Choose the track kind.",
      "example": "<track src=\"show.vtt\" srclang=\"en\" …>",
      "choices": [
        [
          "kind=\"chapters\"",
          "Chapters provide navigation points, not a transcript of sounds."
        ],
        [
          "kind=\"captions\"",
          "Captions can convey dialogue and important sounds. The VTT file must contain them."
        ],
        [
          "kind=\"metadata\"",
          "Metadata is designed for scripts and is not a visible caption track."
        ]
      ],
      "correct": 1,
      "lesson": "8-2",
      "trace": [
        "Start playback",
        "Read the VTT cues",
        "Display speech and sounds"
      ]
    }
  ]
};
