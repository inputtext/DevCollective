/** Curated conceptual checks for Level 0. All legacy lesson IDs are retained for persisted progress. */
export interface Level0Question {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}
export const LEVEL0_QUESTIONS: Record<string, Level0Question[]> = {
  "cse-map": [
    {
      "id": "cse-map-q1",
      "prompt": "A team needs to find the fastest route through a large graph. Which area is most directly involved?",
      "options": [
        "Database administration",
        "Interface styling",
        "Algorithms and data structures"
      ],
      "correctIndex": 2,
      "explanation": "Graphs and algorithmic complexity guide route finding."
    },
    {
      "id": "cse-map-q2",
      "prompt": "A service must reliably store user accounts across restarts. Which component owns persistence?",
      "options": [
        "DNS resolver",
        "Database or persistent storage",
        "CPU cache"
      ],
      "correctIndex": 1,
      "explanation": "Databases and storage preserve information beyond a single process."
    }
  ],
  "how-software-comes-together": [
    {
      "id": "how-software-comes-together-q1",
      "prompt": "A React browser page requests user profiles from a backend. What crosses the network?",
      "options": [
        "An HTTP request to an API",
        "A Git commit",
        "A C compiler output"
      ],
      "correctIndex": 0,
      "explanation": "Client and server exchange HTTP requests and responses."
    },
    {
      "id": "how-software-comes-together-q2",
      "prompt": "After a server restarts, saved user profiles remain. What normally makes this possible?",
      "options": [
        "The JavaScript call stack",
        "Browser rendering",
        "Persistent data storage"
      ],
      "correctIndex": 2,
      "explanation": "Durable storage, rather than in-memory process state, preserves records."
    }
  ],
  "cse-foundations-checkpoint": [
    {
      "id": "cse-foundations-checkpoint-q1",
      "prompt": "A page displays stale inventory even though the database is current. What should you investigate first?",
      "options": [
        "Git branch naming",
        "Caching and data-fetching behavior",
        "Monitor resolution"
      ],
      "correctIndex": 1,
      "explanation": "Stale data often involves an application cache or when fresh data is requested."
    },
    {
      "id": "cse-foundations-checkpoint-q2",
      "prompt": "A service crashes because it runs out of memory. Which abstraction explains the failure?",
      "options": [
        "Operating-system process memory",
        "DNS registration",
        "CSS selectors"
      ],
      "correctIndex": 0,
      "explanation": "The OS tracks process address spaces and available resources."
    },
    {
      "id": "cse-foundations-checkpoint-q3",
      "prompt": "A developer implements a faster search over a large dataset. Which discipline underpins the improvement?",
      "options": [
        "Network cabling",
        "Product marketing",
        "Algorithms and data structures"
      ],
      "correctIndex": 2,
      "explanation": "The choice of algorithm and data structure affects running time and memory."
    }
  ],
  "git-mental-model": [
    {
      "id": "git-mental-model-q1",
      "prompt": "You edited three files but want only one in the next commit. What should you use?",
      "options": [
        "git push",
        "git clone",
        "The staging area (git add)"
      ],
      "correctIndex": 2,
      "explanation": "The index contains the selected snapshot for the next commit."
    },
    {
      "id": "git-mental-model-q2",
      "prompt": "What does git commit normally record?",
      "options": [
        "Only unstaged files",
        "A snapshot of staged changes in local history",
        "Changes directly on GitHub"
      ],
      "correctIndex": 1,
      "explanation": "A commit records the staged tree locally; pushing is a separate operation."
    }
  ],
  "git-core-workflow": [
    {
      "id": "git-core-workflow-q1",
      "prompt": "Which command shows changed and staged files before a commit?",
      "options": [
        "git log --delete",
        "git status",
        "git clone"
      ],
      "correctIndex": 1,
      "explanation": "git status reports the state of your working tree and index."
    },
    {
      "id": "git-core-workflow-q2",
      "prompt": "You committed locally and want colleagues to see the branch on a remote. What is next?",
      "options": [
        "git push",
        "git init",
        "git restore ."
      ],
      "correctIndex": 0,
      "explanation": "Push transfers your local commits to a remote repository."
    }
  ],
  "git-github-workflow": [
    {
      "id": "git-github-workflow-q1",
      "prompt": "What is the main purpose of opening a pull request?",
      "options": [
        "Compile code into machine instructions",
        "Install a database",
        "Discuss and review proposed changes before merging"
      ],
      "correctIndex": 2,
      "explanation": "A PR provides a review and collaboration workflow for changes."
    },
    {
      "id": "git-github-workflow-q2",
      "prompt": "A merge conflict occurs because two branches edit the same lines. What should you do?",
      "options": [
        "Push both versions without resolving",
        "Resolve the conflicting changes and test the result",
        "Delete repository history"
      ],
      "correctIndex": 1,
      "explanation": "Git asks the author to choose an accurate combined result when it cannot merge automatically."
    }
  ],
  "git-practical-checkpoint": [
    {
      "id": "git-practical-checkpoint-q1",
      "prompt": "You need to experiment without changing the release branch. What is the safest Git feature?",
      "options": [
        "A dedicated feature branch",
        "Force-push main immediately",
        "Delete main"
      ],
      "correctIndex": 0,
      "explanation": "Branches isolate work until it is reviewed and merged."
    },
    {
      "id": "git-practical-checkpoint-q2",
      "prompt": "You accidentally staged a secret before committing. Which action is appropriate first?",
      "options": [
        "Push it to see whether CI fails",
        "Create a public tag",
        "Unstage it and remove it from the intended commit"
      ],
      "correctIndex": 2,
      "explanation": "Sensitive files must not enter committed or published history."
    },
    {
      "id": "git-practical-checkpoint-q3",
      "prompt": "After merging, how do you verify your application still works?",
      "options": [
        "Skip review if conflicts were absent",
        "Run relevant tests and inspect the merged result",
        "Assume merge success implies correct behavior"
      ],
      "correctIndex": 1,
      "explanation": "A clean merge does not guarantee correct behavior."
    }
  ],
  "network-basics": [
    {
      "id": "network-basics-q1",
      "prompt": "A laptop sends traffic to a different network. Which device usually forwards it to the next network?",
      "options": [
        "CPU cache",
        "Router",
        "Keyboard"
      ],
      "correctIndex": 1,
      "explanation": "Routers forward packets between networks."
    },
    {
      "id": "network-basics-q2",
      "prompt": "Two services share one server IP address. What identifies each service endpoint?",
      "options": [
        "Transport-layer port",
        "Browser zoom level",
        "Screen width"
      ],
      "correctIndex": 0,
      "explanation": "An IP address identifies the host; ports distinguish application endpoints."
    }
  ],
  "dns-http-tcp": [
    {
      "id": "dns-http-tcp-q1",
      "prompt": "What is the primary job of DNS when you enter a domain name?",
      "options": [
        "Resolve a name to address information",
        "Encrypt your database",
        "Render HTML"
      ],
      "correctIndex": 0,
      "explanation": "DNS provides records used to locate hosts and services."
    },
    {
      "id": "dns-http-tcp-q2",
      "prompt": "What does HTTPS add to ordinary HTTP communication?",
      "options": [
        "Automatic database backups",
        "Mandatory TCP on every HTTP version",
        "Transport security using TLS"
      ],
      "correctIndex": 2,
      "explanation": "HTTPS authenticates and protects the connection through TLS; modern HTTP may use different transports."
    }
  ],
  "url-to-page": [
    {
      "id": "url-to-page-q1",
      "prompt": "A domain works by IP but not by its hostname. Which layer should be investigated first?",
      "options": [
        "Git commits",
        "DNS resolution",
        "CSS layout"
      ],
      "correctIndex": 1,
      "explanation": "DNS maps domain names to network addresses."
    },
    {
      "id": "url-to-page-q2",
      "prompt": "A browser receives a 404 response. What does that indicate?",
      "options": [
        "The server could not find the requested resource",
        "The CPU is offline",
        "The DNS lookup always failed"
      ],
      "correctIndex": 0,
      "explanation": "404 is an HTTP status returned after a request reaches a server."
    }
  ],
  "network-checkpoint": [
    {
      "id": "network-checkpoint-q1",
      "prompt": "A TLS certificate error appears before content loads. What failed?",
      "options": [
        "Establishing a trusted secure connection",
        "The SQL query parser",
        "The CSS cascade"
      ],
      "correctIndex": 0,
      "explanation": "TLS certificate validation happens while securing the connection."
    },
    {
      "id": "network-checkpoint-q2",
      "prompt": "Your server returns HTTP 500. Which component should you inspect first?",
      "options": [
        "Monitor driver",
        "Ethernet cable color",
        "Server application and its logs"
      ],
      "correctIndex": 2,
      "explanation": "500 indicates a server-side error, though upstream services may be involved."
    },
    {
      "id": "network-checkpoint-q3",
      "prompt": "Which protocol expresses methods like GET and POST?",
      "options": [
        "IP",
        "HTTP",
        "DNS"
      ],
      "correctIndex": 1,
      "explanation": "HTTP specifies request methods and response semantics."
    }
  ],
  "c-syntax-control-flow": [
    {
      "id": "c-syntax-control-flow-q1",
      "prompt": "In C, which construct repeats a block while a condition remains true?",
      "options": [
        "while loop",
        "struct declaration",
        "return type"
      ],
      "correctIndex": 0,
      "explanation": "while and for statements implement repetition."
    },
    {
      "id": "c-syntax-control-flow-q2",
      "prompt": "What does a function return type describe in C?",
      "options": [
        "The name of the source file",
        "The amount of RAM available",
        "The type of value returned to the caller"
      ],
      "correctIndex": 2,
      "explanation": "A function declaration specifies the return type and parameter types."
    }
  ],
  "c-arrays-pointers": [
    {
      "id": "c-arrays-pointers-q1",
      "prompt": "For int values[3], what is the last valid index?",
      "options": [
        "1",
        "2",
        "3"
      ],
      "correctIndex": 1,
      "explanation": "C arrays are zero-indexed; indices range from 0 to length minus one."
    },
    {
      "id": "c-arrays-pointers-q2",
      "prompt": "What value does a C pointer normally hold?",
      "options": [
        "A memory address",
        "A network packet",
        "The number of source files"
      ],
      "correctIndex": 0,
      "explanation": "A pointer stores an address of an object or function of an appropriate type."
    }
  ],
  "c-memory-functions": [
    {
      "id": "c-memory-functions-q1",
      "prompt": "Why can the linker report an undefined reference?",
      "options": [
        "A required symbol definition was not found",
        "A website has no HTTPS",
        "A variable has an odd name"
      ],
      "correctIndex": 0,
      "explanation": "Linking resolves referenced symbols across object files and libraries."
    },
    {
      "id": "c-memory-functions-q2",
      "prompt": "Which memory region typically holds dynamically allocated objects from malloc?",
      "options": [
        "Git index",
        "DNS cache",
        "Heap (dynamic storage)"
      ],
      "correctIndex": 2,
      "explanation": "malloc allocates storage with dynamic lifetime until free is called."
    }
  ],
  "c-foundations-checkpoint": [
    {
      "id": "c-foundations-checkpoint-q1",
      "prompt": "What does sizeof(char) equal in C?",
      "options": [
        "1 by definition",
        "8",
        "Depends on the number of characters in a string"
      ],
      "correctIndex": 0,
      "explanation": "A char is defined as one byte; the byte may contain more than eight bits."
    },
    {
      "id": "c-foundations-checkpoint-q2",
      "prompt": "Why must a C string leave space for an extra character?",
      "options": [
        "For a newline inserted automatically",
        "To store its length at index -1",
        "For the terminating '\\0' byte"
      ],
      "correctIndex": 2,
      "explanation": "Null-terminated strings need space for the terminator."
    },
    {
      "id": "c-foundations-checkpoint-q3",
      "prompt": "What happens if an array is accessed beyond its bounds in C?",
      "options": [
        "Guaranteed compilation failure",
        "Undefined behavior",
        "Guaranteed zero"
      ],
      "correctIndex": 1,
      "explanation": "Out-of-bounds access invokes undefined behavior and must be avoided."
    }
  ],
  "study-senior-stories": [
    {
      "id": "study-senior-stories-q1",
      "prompt": "You need to list files, inspect folders, and run tools reproducibly. What is a useful skill?",
      "options": [
        "Adding CSS animations",
        "Using the command-line shell",
        "Changing wallpaper"
      ],
      "correctIndex": 1,
      "explanation": "The shell helps inspect files and automate developer workflows."
    },
    {
      "id": "study-senior-stories-q2",
      "prompt": "You want to understand a tool's command options without guessing. What should you consult?",
      "options": [
        "The tool's built-in help or official documentation",
        "Random copied commands without context",
        "An unrelated video title"
      ],
      "correctIndex": 0,
      "explanation": "Official help and docs describe supported flags and behavior."
    }
  ],
  "study-planning": [
    {
      "id": "study-planning-q1",
      "prompt": "A test fails intermittently. Which approach is most useful?",
      "options": [
        "Remove the test",
        "Reproduce the failure and isolate inputs or conditions",
        "Change random lines until it passes"
      ],
      "correctIndex": 1,
      "explanation": "A reproducible minimal case makes debugging systematic."
    },
    {
      "id": "study-planning-q2",
      "prompt": "Before asking for code review, what should you ideally do?",
      "options": [
        "Run tests and explain the change",
        "Disable validation to save time",
        "Merge immediately"
      ],
      "correctIndex": 0,
      "explanation": "Validation and a clear summary help reviewers understand the evidence."
    }
  ],
  "study-reflection": [
    {
      "id": "study-reflection-q1",
      "prompt": "Which practice strengthens long-term retention of a technical topic?",
      "options": [
        "Re-read a slide once without testing recall",
        "Switch topics constantly without reviewing",
        "Practice recall and revisit it over time"
      ],
      "correctIndex": 2,
      "explanation": "Retrieval practice and spaced review help retain knowledge."
    },
    {
      "id": "study-reflection-q2",
      "prompt": "You cannot explain a bug fix. What is the best next step?",
      "options": [
        "Stop tracking the issue",
        "Write down the cause, evidence, and verification",
        "Claim the fix works because the page renders once"
      ],
      "correctIndex": 1,
      "explanation": "A clear explanation makes the change reproducible and reviewable."
    }
  ],
  "hardware-basics": [
    {
      "id": "hardware-basics-q1",
      "prompt": "Which component typically stores information when a computer is powered off?",
      "options": [
        "SSD or other non-volatile storage",
        "RAM",
        "CPU registers"
      ],
      "correctIndex": 0,
      "explanation": "Persistent storage retains data without power."
    },
    {
      "id": "hardware-basics-q2",
      "prompt": "Why is CPU cache helpful?",
      "options": [
        "It replaces persistent backups",
        "It sends DNS queries",
        "It reduces the cost of frequent memory accesses"
      ],
      "correctIndex": 2,
      "explanation": "Cache holds data closer to the processor to reduce access latency."
    }
  ],
  "os-basics": [
    {
      "id": "os-basics-q1",
      "prompt": "Two applications need independent memory protection. Which OS concept helps provide it?",
      "options": [
        "Separate process address spaces",
        "CSS modules",
        "Git tags"
      ],
      "correctIndex": 0,
      "explanation": "Processes have isolated address spaces enforced by the OS and hardware."
    },
    {
      "id": "os-basics-q2",
      "prompt": "What is the responsibility of a filesystem?",
      "options": [
        "Resolve DNS names",
        "Render page fonts",
        "Organize and manage stored files and directories"
      ],
      "correctIndex": 2,
      "explanation": "Filesystems implement file organization and persistence."
    }
  ],
  "execution-cycle": [
    {
      "id": "execution-cycle-q1",
      "prompt": "What is one important role of a compiler for C source code?",
      "options": [
        "Translate source into lower-level representation or machine code",
        "Store user profiles",
        "Respond to HTTP requests"
      ],
      "correctIndex": 0,
      "explanation": "A compiler transforms source to a lower-level form that can be linked or executed."
    },
    {
      "id": "execution-cycle-q2",
      "prompt": "What allows a running program to request file access?",
      "options": [
        "A Git remote",
        "An HTML class name",
        "Operating-system APIs or system calls"
      ],
      "correctIndex": 2,
      "explanation": "Programs use OS-provided interfaces to access protected resources."
    }
  ],
  "fundamentals-checkpoint": [
    {
      "id": "fundamentals-checkpoint-q1",
      "prompt": "A program closes and its unsaved work disappears. Which memory property helps explain this?",
      "options": [
        "DNS expires immediately",
        "RAM is volatile",
        "SSDs are volatile by default"
      ],
      "correctIndex": 1,
      "explanation": "Process memory is generally not retained after the process exits."
    },
    {
      "id": "fundamentals-checkpoint-q2",
      "prompt": "An application is blocked from reading another user's private files. What enforces this?",
      "options": [
        "Operating-system permissions",
        "The CSS box model",
        "A browser bookmark"
      ],
      "correctIndex": 0,
      "explanation": "The OS checks access controls for protected resources."
    },
    {
      "id": "fundamentals-checkpoint-q3",
      "prompt": "A program uses much more memory than physical RAM. What may the OS use?",
      "options": [
        "Git branches",
        "HTTP redirects",
        "Virtual memory and paging"
      ],
      "correctIndex": 2,
      "explanation": "Operating systems may map virtual memory to physical memory and backing storage."
    }
  ]
};

export function gradeLevel0Answers(submoduleId: string, answers: unknown): { passed: boolean; correct: number; total: number } {
  const questions = LEVEL0_QUESTIONS[submoduleId];
  if (!questions?.length || !answers || typeof answers !== 'object' || Array.isArray(answers)) {
    return { passed: false, correct: 0, total: questions?.length ?? 0 };
  }
  const responses = answers as Record<string, unknown>;
  const correct = questions.reduce((sum, item) => sum + (Number.isInteger(responses[item.id]) && responses[item.id] === item.correctIndex ? 1 : 0), 0);
  return { passed: correct === questions.length, correct, total: questions.length };
}
