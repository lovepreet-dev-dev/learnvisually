/* Catalog of CS topic pages. built:true only for finished pages. */
window.CSCatalog = {
 "subjects": [
  {
   "id": "os",
   "title": "Operating Systems",
   "blurb": "Processes, scheduling, synchronization, deadlock, memory, files.",
   "color": "a"
  },
  {
   "id": "dbms",
   "title": "DBMS",
   "blurb": "ER model, relational algebra, SQL, normalization, transactions, indexing.",
   "color": "c"
  },
  {
   "id": "algo",
   "title": "Algorithms",
   "blurb": "Asymptotics, recurrences, sorting, DP, graphs, backtracking.",
   "color": "b"
  },
  {
   "id": "ds",
   "title": "Data Structures",
   "blurb": "Trees, traversals, binary search trees and counting.",
   "color": "d"
  },
  {
   "id": "toc",
   "title": "Theory of Computation",
   "blurb": "Languages, DFA, grammars, Turing machines, decidability.",
   "color": "a"
  },
  {
   "id": "cd",
   "title": "Compiler Design",
   "blurb": "Phases, lexing, FIRST/FOLLOW, LL/LR parsing, SDT, optimization.",
   "color": "c"
  },
  {
   "id": "coa",
   "title": "Computer Organization",
   "blurb": "CPU, registers, buses, instruction formats, addressing modes.",
   "color": "b"
  }
 ],
 "topics": [
  {
   "subject": "os",
   "slug": "kernel-shell-system-calls",
   "title": "Kernel, Shell & System Calls",
   "summary": "Step through printf, fopen and fork as real system calls; grow a fork() tree.",
   "built": true
  },
  {
   "subject": "os",
   "slug": "user-mode-kernel-mode",
   "title": "User Mode & Kernel Mode",
   "summary": "Be the CPU: watch the mode bit flip on traps, interrupts and exceptions.",
   "built": true
  },
  {
   "subject": "os",
   "slug": "os-structures",
   "title": "OS Structures",
   "summary": "Route a file read and a driver crash through simple, monolithic, layered, micro and hybrid kernels.",
   "built": true
  },
  {
   "subject": "os",
   "slug": "types-of-os",
   "title": "Types of Operating Systems",
   "summary": "Simulate uni-, multi-programming and time-sharing tick by tick; plot CPU use = 1 − pⁿ.",
   "built": true
  },
  {
   "subject": "os",
   "slug": "process-and-pcb",
   "title": "Process & PCB",
   "summary": "Step a C program: stack, heap, data and code grow while the PCB updates live.",
   "built": true
  },
  {
   "subject": "os",
   "slug": "process-states-schedulers",
   "title": "Process States & Schedulers",
   "summary": "Drive Game, Mail, Music and WhatsApp through the 7-state model as all three schedulers.",
   "built": true
  },
  {
   "subject": "os",
   "slug": "context-switch",
   "title": "Context Switch",
   "summary": "Watch registers saved into one PCB and loaded from another; measure switching overhead.",
   "built": true
  },
  {
   "subject": "os",
   "slug": "cpu-scheduling-basics",
   "title": "CPU Scheduling Basics",
   "summary": "AT, BT, CT, TAT, WT, RT on one timeline; step any algorithm on your own process table.",
   "built": true
  },
  {
   "subject": "os",
   "slug": "fcfs",
   "title": "FCFS Scheduling",
   "summary": "Step FCFS on the notes' examples (idle CPU included) and watch the convoy effect live.",
   "built": true
  },
  {
   "subject": "os",
   "slug": "sjf-srtf",
   "title": "SJF & SRTF",
   "summary": "Watch SRTF preempt at each arrival on GATE 2014–2017 data; predict bursts by exponential averaging.",
   "built": true
  },
  {
   "subject": "os",
   "slug": "priority-scheduling",
   "title": "Priority Scheduling",
   "summary": "Preemptive vs non-preemptive priority on the notes' examples; starve a job, then rescue it with aging.",
   "built": true
  },
  {
   "subject": "os",
   "slug": "round-robin",
   "title": "Round Robin",
   "summary": "Rotate the ready queue with the arrival-first rule; sweep the quantum against response, TAT and switches.",
   "built": true
  },
  {
   "subject": "os",
   "slug": "hrrn",
   "title": "HRRN",
   "summary": "See every response ratio at each decision; compare HRRN with SJF on average and worst-case wait.",
   "built": true
  },
  {
   "subject": "os",
   "slug": "multilevel-queues",
   "title": "Multilevel Queues",
   "summary": "Watch processes sink from q=8 to q=16 to FCFS, get preempted by newcomers, and rise with aging.",
   "built": true
  },
  {
   "subject": "os",
   "slug": "real-time-scheduling",
   "title": "Real-time Scheduling (RM & EDF)",
   "summary": "Periodic tasks, utilization and the RM bound; watch RM miss a deadline that EDF meets.",
   "built": true
  },
  {
   "subject": "os",
   "slug": "race-condition-critical-section",
   "title": "Race Condition & Critical Section",
   "summary": "Be the scheduler for load–change–store steps, then explore every interleaving (incl. GATE 2013).",
   "built": true
  },
  {
   "subject": "os",
   "slug": "software-sync-peterson",
   "title": "Software Sync & Peterson",
   "summary": "Lock, turn, flags and Peterson run line by line; a state-space checker proves which requirement each breaks.",
   "built": true
  },
  {
   "subject": "os",
   "slug": "hardware-sync-tsl",
   "title": "Hardware Sync (TSL, Swap)",
   "summary": "TSL, Swap, the GATE 2012 FAA lock and a ticket lock under a state-space checker; priority inversion simulator.",
   "built": true
  },
  {
   "subject": "os",
   "slug": "semaphores",
   "title": "Semaphores",
   "summary": "Semaphore playground (GATE 2003/2013/2000 programs, every interleaving explored) and a blocking counting semaphore.",
   "built": true
  },
  {
   "subject": "os",
   "slug": "classic-sync-problems",
   "title": "Classic Sync Problems",
   "summary": "Producer–consumer, readers–writers and dining philosophers: run, break and explore every interleaving (GATE 2014, 1996).",
   "built": true
  },
  {
   "subject": "os",
   "slug": "deadlock-conditions-rag",
   "title": "Deadlock Conditions & RAG",
   "summary": "The four conditions and an editable resource-allocation graph with cycle finding and step-by-step reduction.",
   "built": true
  },
  {
   "subject": "os",
   "slug": "deadlock-prevention",
   "title": "Deadlock Prevention",
   "summary": "Break one of the four conditions; brute-force the resource-counting worst case and watch lock ordering remove a deadlock.",
   "built": true
  },
  {
   "subject": "os",
   "slug": "bankers-algorithm",
   "title": "Banker's Algorithm",
   "summary": "Step through the safety algorithm on editable matrices, list every safe sequence and test requests (GATE 2014).",
   "built": true
  },
  {
   "subject": "os",
   "slug": "deadlock-detection-recovery",
   "title": "Deadlock Detection & Recovery",
   "summary": "Detection with a Request matrix, victim policies for recovery, and the GATE 2006 condition with your own numbers.",
   "built": true
  },
  {
   "subject": "os",
   "slug": "threads",
   "title": "Threads",
   "summary": "What threads share, fork() vs pthread_create(), and a many-to-one / one-to-one / many-to-many simulator.",
   "built": true
  },
  {
   "subject": "os",
   "slug": "fork-ipc",
   "title": "fork() & IPC",
   "summary": "Build fork() programs and watch the process tree grow; zombies, orphans and the IPC methods.",
   "built": true
  },
  {
   "subject": "os",
   "slug": "contiguous-memory-allocation",
   "title": "Contiguous Memory Allocation",
   "summary": "First/next/best/worst fit on fixed and variable partitions, fragmentation and compaction (GATE 2015).",
   "built": true
  },
  {
   "subject": "os",
   "slug": "paging-tlb",
   "title": "Paging & TLB",
   "summary": "Translate addresses through a TLB and page table bit by bit; effective access time from the hit ratio (GATE 2014/2015/2001).",
   "built": true
  },
  {
   "subject": "os",
   "slug": "multilevel-paging",
   "title": "Multilevel Paging",
   "summary": "Split an address into per-level indexes, walk the tables, compare memory with a flat table; solve GATE page-size questions.",
   "built": true
  },
  {
   "subject": "os",
   "slug": "segmentation",
   "title": "Segmentation",
   "summary": "Segment table of base and limit; translate (s, d) with the limit check on a live memory map.",
   "built": true
  },
  {
   "subject": "os",
   "slug": "virtual-memory-page-faults",
   "title": "Virtual Memory & Page Faults",
   "summary": "Demand paging reference by reference with valid bits and the six fault-handling steps; EAT with page faults (GATE 2011).",
   "built": true
  },
  {
   "subject": "os",
   "slug": "page-replacement",
   "title": "Page Replacement",
   "summary": "FIFO, LRU, Optimal, Clock, LIFO, MRU, LFU on your string with reasons for each eviction; Belady chart (GATE 2009–2017).",
   "built": true
  },
  {
   "subject": "os",
   "slug": "thrashing-working-set",
   "title": "Thrashing & Working Set",
   "summary": "Slide a working-set window over a reference string; see utilisation collapse past the point where working sets fit.",
   "built": true
  },
  {
   "subject": "os",
   "slug": "file-systems",
   "title": "File Systems",
   "summary": "Inode max-file-size and byte-offset calculator; contiguous vs linked vs indexed reads on a disk map (GATE 2004/2008/2012/2019).",
   "built": true
  },
  {
   "subject": "os",
   "slug": "disk-scheduling",
   "title": "Disk Scheduling",
   "summary": "FCFS, SSTF, SCAN, C-SCAN, LOOK, C-LOOK with a head-movement chart and all-six comparison (GATE 2009/2014/2016).",
   "built": true
  },
  {
   "subject": "os",
   "slug": "io-dma",
   "title": "I/O & DMA",
   "summary": "Polling vs interrupts vs DMA: CPU time with your own numbers and a who-is-busy timeline (GATE 2004 DMA).",
   "built": true
  },
  {
   "subject": "dbms",
   "slug": "dbms-vs-file-system",
   "title": "DBMS vs File System",
   "summary": "Run inconsistency, a mid-transfer crash and a lost update with files and with a DBMS, side by side.",
   "built": true
  },
  {
   "subject": "dbms",
   "slug": "three-schema-architecture",
   "title": "Three-Schema Architecture",
   "summary": "Apply physical and logical changes to a college database and see which mappings absorb them and which apps break.",
   "built": true
  },
  {
   "subject": "dbms",
   "slug": "er-model",
   "title": "ER Model",
   "summary": "Design an entity, see its Chen diagram, and convert composite, multivalued and derived attributes to tables step by step.",
   "built": true
  },
  {
   "subject": "dbms",
   "slug": "relationships-cardinality",
   "title": "Relationships & Cardinality",
   "summary": "Link entities in a grid and read off cardinality, participation and (min, max), plus the table design (GATE 2018).",
   "built": true
  },
  {
   "subject": "dbms",
   "slug": "weak-entity-er-to-tables",
   "title": "Weak Entities & ER to Tables",
   "summary": "Weak entities, discriminators and owners, plus an ER-to-tables converter that counts the minimum tables step by step (GATE 2004, UGC NET).",
   "built": true
  },
  {
   "subject": "dbms",
   "slug": "relational-model-keys",
   "title": "Relational Model & Keys",
   "summary": "Relations, degree and cardinality; a lab that tests every column set of a table for super and candidate keys, and a super-key counter (GATE 2011–2022).",
   "built": true
  },
  {
   "subject": "dbms",
   "slug": "foreign-keys-integrity",
   "title": "Foreign Keys & Integrity",
   "summary": "Delete rows and watch CASCADE / SET NULL / RESTRICT ripple step by step; insert checks; 9 GATE PYQs 1997–2021.",
   "built": true
  },
  {
   "subject": "dbms",
   "slug": "relational-algebra",
   "title": "Relational Algebra",
   "summary": "Run σ, π, ρ, ∪, ∩, − and × on tables you edit and watch the result build row by row; degree/cardinality rules; 16 GATE PYQs.",
   "built": true
  },
  {
   "subject": "dbms",
   "slug": "joins-division",
   "title": "Joins & Division",
   "summary": "Step through θ, equi, natural and outer joins pair by pair (NULL rows appear), tick the ÷ checklist; 21 GATE PYQs 1996–2024.",
   "built": true
  },
  {
   "subject": "dbms",
   "slug": "tuple-relational-calculus",
   "title": "Tuple Relational Calculus",
   "summary": "TRC lab: type a query, step the tuple variable row by row with a ∃/∀ search trace; safe vs unsafe; 12 GATE PYQs.",
   "built": true
  },
  {
   "subject": "dbms",
   "slug": "sql-basics",
   "title": "SQL Basics",
   "summary": "Run CREATE/INSERT/UPDATE/DELETE/SELECT on your own tables; watch WHERE test each row, AND before OR, clause order, DELETE vs TRUNCATE vs DROP.",
   "built": true
  },
  {
   "subject": "dbms",
   "slug": "sql-joins",
   "title": "SQL Joins",
   "summary": "Step through INNER, LEFT, RIGHT, FULL, NATURAL and self joins row by row, watch NULL ghost rows appear; 7 GATE PYQs + UGC NET.",
   "built": true
  },
  {
   "subject": "dbms",
   "slug": "sql-group-by-having",
   "title": "GROUP BY & HAVING",
   "summary": "Watch rows drop into GROUP BY buckets, HAVING test whole groups, aggregates skip NULL; NULL calculator; 10 GATE PYQs.",
   "built": true
  },
  {
   "subject": "dbms",
   "slug": "sql-subqueries",
   "title": "SQL Subqueries",
   "summary": "Run IN, EXISTS, ANY/ALL, scalar and correlated subqueries on real GATE tables and watch them evaluate row by row; 17 GATE PYQs.",
   "built": true
  },
  {
   "subject": "dbms",
   "slug": "sql-nulls-views",
   "title": "NULLs & Views",
   "summary": "Three-valued logic, IS NULL, aggregates skipping NULLs, the NOT IN trap and views — SQL lab plus TRUE/FALSE/UNKNOWN calculator; GATE PYQs.",
   "built": true
  },
  {
   "subject": "dbms",
   "slug": "functional-dependencies-closure",
   "title": "Functional Dependencies & Closure",
   "summary": "Closure stepper (each FD fires or skips, superkey and implied-FD check) plus an instance checker that finds violating row pairs; 9 GATE PYQs.",
   "built": true
  },
  {
   "subject": "dbms",
   "slug": "candidate-keys",
   "title": "Finding Candidate Keys",
   "summary": "Key finder: sorts attributes into core / both / right-only, tests sets smallest-first, skips supersets; counts superkeys and prime attributes; 7 GATE PYQs.",
   "built": true
  },
  {
   "subject": "dbms",
   "slug": "minimal-cover-equivalence",
   "title": "Minimal Cover & Equivalence",
   "summary": "Minimal cover stepper (split, extraneous left attributes, redundant FDs, proof of equivalence) and an F ≡ G checker; GATE 2017 + notes examples.",
   "built": true
  },
  {
   "subject": "dbms",
   "slug": "normal-forms",
   "title": "Normal Forms",
   "summary": "NF checker: keys, then each FD classified (OK / BCNF-only / partial / transitive), hidden partial-dependency scan, highest NF; 16 GATE PYQs.",
   "built": true
  },
  {
   "subject": "dbms",
   "slug": "lossless-dependency-preserving",
   "title": "Lossless & Dependency-Preserving",
   "summary": "Chase tableau stepped FD by FD for lossless join, dependency-preservation closure test and BCNF check per table; 10 GATE PYQs.",
   "built": true
  },
  {
   "subject": "dbms",
   "slug": "transactions-acid",
   "title": "Transactions & ACID",
   "summary": "Run two transfers step by step, crash the system anywhere and watch atomicity, consistency, isolation and durability hold or break (lost update, dirty read).",
   "built": true
  },
  {
   "subject": "dbms",
   "slug": "schedules-serializability",
   "title": "Schedules & Serializability",
   "summary": "Type any schedule and watch the precedence graph grow edge by edge: cycle test, every equivalent serial order, view-serializability check and a schedule counter.",
   "built": true
  },
  {
   "subject": "dbms",
   "slug": "recoverability",
   "title": "Recoverability",
   "summary": "Step through schedules with commits and aborts: dirty reads, cascading rollbacks and irrecoverable commits, placed on the strict ⊂ cascadeless ⊂ recoverable ladder.",
   "built": true
  },
  {
   "subject": "dbms",
   "slug": "locking-2pl",
   "title": "Locking & 2PL",
   "summary": "A live lock manager: run transactions under basic, strict, rigorous and conservative 2PL and watch S/X locks, waits, lock points and deadlocks.",
   "built": true
  },
  {
   "subject": "dbms",
   "slug": "timestamp-ordering",
   "title": "Timestamp Ordering",
   "summary": "Step through any schedule with a live R-TS / W-TS table: see late reads and writes rejected, then switch on the Thomas write rule.",
   "built": true
  },
  {
   "subject": "dbms",
   "slug": "deadlock-wait-die-wound-wait",
   "title": "Wait-Die & Wound-Wait",
   "summary": "Replay the same lock requests with no scheme, wait-for-graph detection, wait-die and wound-wait: who waits, who is rolled back, and why nobody starves.",
   "built": true
  },
  {
   "subject": "dbms",
   "slug": "log-based-recovery",
   "title": "Log-based Recovery",
   "summary": "Write a log, crash it after any record and watch recovery find the checkpoint, build undo and redo lists and repair the data (immediate vs deferred update).",
   "built": true
  },
  {
   "subject": "dbms",
   "slug": "isolation-levels-mvcc",
   "title": "Isolation Levels & MVCC",
   "summary": "Run the same two transactions at all four SQL isolation levels on an MVCC engine: dirty and non-repeatable reads, phantoms, lost updates and write skew.",
   "built": true
  },
  {
   "subject": "dbms",
   "slug": "indexing-bplus-trees",
   "title": "Indexing & B+ Trees",
   "summary": "Insert keys and watch B+ tree leaves split and the tree grow, run range queries node by node, and compute node order and index levels from block sizes.",
   "built": true
  },
  {
   "subject": "dbms",
   "slug": "hashing",
   "title": "Hashing",
   "summary": "Insert keys into static hashing with overflow chains or extendible hashing with a doubling directory, step by step — and when hashing beats a B+ tree.",
   "built": true
  },
  {
   "subject": "dbms",
   "slug": "query-processing-join-cost",
   "title": "Query Processing & Join Cost",
   "summary": "Count block reads for nested-loop, block nested-loop, indexed, merge and hash joins with either table outside, and watch the reads block by block.",
   "built": true
  },
  {
   "subject": "algo",
   "slug": "asymptotic-notation",
   "title": "Asymptotic Notation",
   "summary": "Plot f and g, pick c and n₀ and step through checkpoints to prove O/Ω/Θ; limit test, properties, cases; 21 GATE PYQs 2000–2026.",
   "built": true
  },
  {
   "subject": "algo",
   "slug": "loop-analysis",
   "title": "Loop Analysis",
   "summary": "Build a loop nest, run each pass with a live counter, compare the exact count with the formula and Θ class; 16 GATE PYQs.",
   "built": true
  },
  {
   "subject": "algo",
   "slug": "recurrences-master-theorem",
   "title": "Recurrences & Master Theorem",
   "summary": "Enter a, b, f(n): see the master-theorem case, grow the recursion tree level by level, check numerically; 35 GATE PYQs.",
   "built": true
  },
  {
   "subject": "algo",
   "slug": "simple-sorts",
   "title": "Bubble, Selection & Insertion Sort",
   "summary": "Step through every comparison, swap and shift of bubble, selection and insertion sort on your own array, with live counters and the inversion count.",
   "built": true
  },
  {
   "subject": "algo",
   "slug": "merge-sort",
   "title": "Merge Sort",
   "summary": "Watch every split and merge (top-down or bottom-up) on your own array, count comparisons and void merges, and find the optimal order to merge sorted files.",
   "built": true
  },
  {
   "subject": "algo",
   "slug": "quick-sort",
   "title": "Quick Sort",
   "summary": "Step through Lomuto partitioning with first, last or middle pivot, watch i and j move, and compare comparisons and recursion depth for each pivot rule.",
   "built": true
  },
  {
   "subject": "algo",
   "slug": "heap-sort",
   "title": "Heap Sort",
   "summary": "Watch your array become a max-heap tree, then see the root swapped to the end and sifted down again, with comparisons and swaps counted.",
   "built": true
  },
  {
   "subject": "algo",
   "slug": "growth-rate-ranking",
   "title": "Growth-Rate Ranking",
   "summary": "Race your own functions from n = 2 to n = 2^512, see who overtakes whom and where, and settle every GATE ordering question with the log trick.",
   "built": true
  },
  {
   "subject": "algo",
   "slug": "floyd-warshall",
   "title": "Floyd–Warshall",
   "summary": "Type a weighted graph and step through every D[i][j] = min(D[i][j], D[i][k] + D[k][j]) check on the graph and the table; rebuild paths, spot negative cycles.",
   "built": true
  },
  {
   "subject": "algo",
   "slug": "dynamic-programming-intro",
   "title": "Dynamic Programming",
   "summary": "Watch plain recursion repeat Fibonacci calls, switch on memoization, then fill subset-sum, knapsack and coin-change tables cell by cell.",
   "built": true
  },
  {
   "subject": "algo",
   "slug": "lcs",
   "title": "Longest Common Subsequence",
   "summary": "Fill the LCS table cell by cell with arrows, trace an answer back, list every distinct LCS, and compare with the longest common substring.",
   "built": true
  },
  {
   "subject": "algo",
   "slug": "matrix-chain",
   "title": "Matrix Chain Multiplication",
   "summary": "Type the matrix sizes, fill the m and s tables diagonal by diagonal comparing every split k, and read off the cheapest bracketing.",
   "built": true
  },
  {
   "subject": "algo",
   "slug": "minimum-spanning-tree",
   "title": "Minimum Spanning Tree",
   "summary": "Run Kruskal or Prim step by step on your own graph, count how many MSTs exist, and learn the cut and cycle properties (42 GATE PYQs).",
   "built": true
  },
  {
   "subject": "algo",
   "slug": "backtracking-branch-bound",
   "title": "Backtracking & Branch and Bound",
   "summary": "Watch N-Queens place, clash and backtrack on a real board, then see branch and bound prune a job-sequencing tree with upper bounds.",
   "built": true
  },
  {
   "subject": "algo",
   "slug": "sum-of-subsets-graph-colouring",
   "title": "Sum of Subsets & Graph Colouring",
   "summary": "Watch the sum-of-subsets tree prune with its two bounds, colour your own graph with m colours, find the chromatic number, and meet Hamiltonian cycles.",
   "built": true
  },
  {
   "subject": "algo",
   "slug": "articulation-points-topological-sort",
   "title": "Articulation Points & Topological Sort",
   "summary": "Kahn's algorithm on your own task graph with every valid order counted, and DFS disc/low finding cut vertices and bridges; 10 GATE PYQs.",
   "built": true
  },
  {
   "subject": "algo",
   "slug": "max-flow",
   "title": "Max Flow (Ford–Fulkerson)",
   "summary": "Ford–Fulkerson / Edmonds–Karp stepper on your own network with residual undo steps, min cut shown and a try-your-own-cut checker; 5 GATE PYQs.",
   "built": true
  },
  {"subject": "algo", "slug": "graph-traversals-bfs-dfs", "title": "Graph Traversals: BFS & DFS", "summary": "Queue vs stack stepper on your own graph (levels, d/f times, edge types, components) plus a valid-BFS/DFS-order checker; 32 GATE PYQs.", "built": true},
  {"subject": "algo", "slug": "shortest-paths-dijkstra", "title": "Shortest Paths: Dijkstra & Bellman–Ford", "summary": "Dijkstra and Bellman–Ford steppers on your own weighted graph: settle order, relaxations, a negative edge fooling Dijkstra, negative-cycle check; 14 GATE PYQs.", "built": true},
  {"subject": "algo", "slug": "greedy-algorithms", "title": "Greedy: Huffman, Fractional Knapsack, Job Sequencing", "summary": "Huffman tree builder from text or frequencies, deadline job-sequencing slots, fractional vs 0/1 greedy vs DP knapsack; 9 GATE PYQs.", "built": true},
  {
   "subject": "ds",
   "slug": "tree-terminology",
   "title": "Tree Terminology",
   "summary": "Walk your own tree node by node: root/leaf/internal, depth, height, degree, ancestors, descendants, k-ary leaf formula, LCRS view; 9 GATE PYQs.",
   "built": true
  },
  {
   "subject": "ds",
   "slug": "binary-tree-formulas",
   "title": "Binary Tree Formulas",
   "summary": "Height/node bounds with tallest vs shortest shapes, n0 = n2 + 1 checked on your tree, 2i/2i+1 array storage stepper; 18 GATE PYQs.",
   "built": true
  },
  {
   "subject": "ds",
   "slug": "tree-traversals",
   "title": "Tree Traversals",
   "summary": "Pre/in/post-order as three touches of one walk, level order with a queue, New-order; call stack and output step by step on your tree; 8 GATE PYQs.",
   "built": true
  },
  {
   "subject": "ds",
   "slug": "tree-from-traversals",
   "title": "Building a Tree from Traversals",
   "summary": "Rebuild a tree from inorder + pre/postorder step by step, BSTs from one traversal, why pre + post fails; 14 GATE PYQs.",
   "built": true
  },
  {
   "subject": "ds",
   "slug": "expression-trees",
   "title": "Expression Trees",
   "summary": "Infix to postfix with an operator stack, the expression tree, one-stack evaluation, prefix/postfix and register labels; 9 GATE PYQs.",
   "built": true
  },
  {
   "subject": "ds",
   "slug": "bst-operations",
   "title": "BST Search, Insert & Delete",
   "summary": "Build your own BST and step through search, insert, delete (successor or predecessor) and range queries comparison by comparison; 17 GATE PYQs.",
   "built": true
  },
  {
   "subject": "ds",
   "slug": "bst-counting",
   "title": "Counting BSTs & Search Paths",
   "summary": "Check any claimed BST search path with a shrinking (low, high) range, and count BST shapes (Catalan), insertion orders and chains; 11 GATE PYQs.",
   "built": true
  },
  {
   "subject": "toc",
   "slug": "strings-languages",
   "title": "Strings & Languages",
   "summary": "Count prefixes, suffixes and substrings and build union, concatenation, powers and Kleene star step by step; 8 GATE + 2 UGC NET PYQs.",
   "built": true
  },
  {
   "subject": "toc",
   "slug": "dfa-basics",
   "title": "DFA Basics",
   "summary": "Build a DFA in an editable table, step strings through it on a live diagram, list accepted strings; 49 GATE + 1 UGC NET PYQs.",
   "built": true
  },
  {
   "subject": "toc",
   "slug": "dfa-design",
   "title": "DFA Design",
   "summary": "Pattern → minimal DFA lab: build from what must be remembered, minimise, check every short string; state-count rules; 23 GATE PYQs.",
   "built": true
  },
  {
   "subject": "toc",
   "slug": "dfa-product-minimization",
   "title": "DFA Product & Minimization",
   "summary": "",
   "built": false
  },
  {
   "subject": "toc",
   "slug": "grammars-chomsky",
   "title": "Grammars & Chomsky Hierarchy",
   "summary": "",
   "built": false
  },
  {
   "subject": "toc",
   "slug": "cfg-simplification-cyk",
   "title": "CFG Simplification & CYK",
   "summary": "",
   "built": false
  },
  {
   "subject": "toc",
   "slug": "turing-machines",
   "title": "Turing Machines",
   "summary": "",
   "built": false
  },
  {
   "subject": "toc",
   "slug": "decidability",
   "title": "Decidability",
   "summary": "",
   "built": false
  },
  {
   "subject": "cd",
   "slug": "compiler-phases",
   "title": "Compiler Phases",
   "summary": "",
   "built": false
  },
  {
   "subject": "cd",
   "slug": "lexical-analysis",
   "title": "Lexical Analysis",
   "summary": "",
   "built": false
  },
  {
   "subject": "cd",
   "slug": "first-follow",
   "title": "FIRST & FOLLOW",
   "summary": "",
   "built": false
  },
  {
   "subject": "cd",
   "slug": "ll1-parsing",
   "title": "LL(1) Parsing",
   "summary": "",
   "built": false
  },
  {
   "subject": "cd",
   "slug": "lr0-slr",
   "title": "LR(0) & SLR",
   "summary": "",
   "built": false
  },
  {
   "subject": "cd",
   "slug": "clr-lalr",
   "title": "CLR(1) & LALR(1)",
   "summary": "",
   "built": false
  },
  {
   "subject": "cd",
   "slug": "operator-precedence",
   "title": "Operator Precedence",
   "summary": "",
   "built": false
  },
  {
   "subject": "cd",
   "slug": "sdt-attributes",
   "title": "SDT & Attributes",
   "summary": "",
   "built": false
  },
  {
   "subject": "cd",
   "slug": "intermediate-code-dag",
   "title": "Intermediate Code & DAG",
   "summary": "",
   "built": false
  },
  {
   "subject": "cd",
   "slug": "code-optimization-liveness",
   "title": "Code Optimization & Liveness",
   "summary": "",
   "built": false
  },
  {
   "subject": "cd",
   "slug": "activation-records",
   "title": "Activation Records",
   "summary": "",
   "built": false
  },
  {
   "subject": "coa",
   "slug": "cpu-registers-buses",
   "title": "CPU, Registers & Buses",
   "summary": "",
   "built": false
  },
  {
   "subject": "coa",
   "slug": "cpu-organizations-risc-cisc",
   "title": "CPU Organizations, RISC & CISC",
   "summary": "",
   "built": false
  },
  {
   "subject": "coa",
   "slug": "instruction-formats-expanding-opcodes",
   "title": "Instruction Formats & Expanding Opcodes",
   "summary": "",
   "built": false
  },
  {
   "subject": "coa",
   "slug": "instruction-cycle",
   "title": "Instruction Cycle",
   "summary": "",
   "built": false
  },
  {
   "subject": "coa",
   "slug": "addressing-modes",
   "title": "Addressing Modes",
   "summary": "",
   "built": false
  },
  {"subject": "ds", "slug": "arrays-address-calculation", "title": "Arrays & Address Calculation", "summary": "Row-major vs column-major, n-D strides and lower-triangular storage: step-through address calculator + 18 GATE PYQs on arrays and pointer arithmetic.", "built": true},
  {"subject": "ds", "slug": "stacks-queues", "title": "Stacks & Queues", "summary": "", "built": false},
  {"subject": "ds", "slug": "linked-lists", "title": "Linked Lists", "summary": "", "built": false},
  {"subject": "ds", "slug": "heaps-priority-queues", "title": "Heaps & Priority Queues", "summary": "", "built": false},
  {"subject": "ds", "slug": "hashing", "title": "Hashing & Collision Resolution", "summary": "", "built": false},
  {"subject": "ds", "slug": "avl-trees", "title": "AVL Trees", "summary": "", "built": false},
  {"subject": "coa", "slug": "cache-memory", "title": "Cache Memory & Mapping", "summary": "", "built": false},
  {"subject": "coa", "slug": "pipelining-hazards", "title": "Pipelining & Hazards", "summary": "", "built": false},
  {"subject": "coa", "slug": "main-memory-organization", "title": "Main Memory, Interleaving & Chips", "summary": "", "built": false},
  {"subject": "coa", "slug": "floating-point-ieee754", "title": "Number Representation & IEEE 754", "summary": "", "built": false},
  {"subject": "coa", "slug": "io-interrupts-dma", "title": "I/O Organization, Interrupts & DMA", "summary": "", "built": false},
  {"subject": "coa", "slug": "alu-datapath-control-unit", "title": "ALU, Data Path & Control Unit (hardwired vs microprogrammed)", "summary": "", "built": false}
 ]
};
