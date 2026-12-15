# TripMate (Travel Agency System) — Practical 01 to 08 Corrections & Correlation Log

**Students:** Purab Sharma (202401040289), Himanshu Patil (202401040328), Vaishnavi Kharpase (202401040349)  
**Course:** Software Architecture Lab (MDM) — 2310331L  
**Domain:** TripMate — Smart Travel Planning & Booking System (Travel Agency Prototype)

---

## Summary of Mistakes Fixed Across Practicals

### Practical 01 — Process Model Identification, SRS, Context & DFD
- **Fixed Requirement Diagram:** Corrected typo `AI Itineraray` → `AI Itinerary`; fixed `«deriveReqt»` and `«satisfy»` UML/SysML arrow directions (dashed open arrow from derived requirement to parent requirement, and from stakeholder/module to requirement); added `Tour Guide` stakeholder.
- **Fixed Context Diagram:** Corrected arrow directions! Previously `Itinerary & confirmation` and `Dashboard & Reports` pointed *into* `TRIPMATE SYSTEM` instead of *out* to `Traveler` and `Admin`. Added `Tour Guide` external entity.
- **Fixed Level-1 DFD:** Replaced generic `Request Gateway` box with proper numbered DFD processes (`1.0 User & Auth`, `2.0 Destination & Package Search`, `3.0 AI Trip Planner`, `4.0 Booking & Customization`, `5.0 Payment & Review`, `6.0 Agency Admin & Tour Guide Ops`) and labeled data stores (`D1 Users`, `D2 Destinations & Packages`, `D3 Itineraries`, `D4 Bookings & Payments`, `D5 Reviews & Guide Updates`).

### Practical 02 — Use Case Analysis & Use Case Diagram
- **Fixed `«include»` Direction & Semantics:**
  - Previously: `Search Destination «include» Use AI Trip Planner` (wrong — searching does not force AI planning). Corrected to: `Use AI Trip Planner «include» Search Destination` (or `Select Travel Package «extend» Use AI Trip Planner`).
  - Previously: `Save Trip «include» View Saved Trips` (wrong). Corrected so `Book Trip «include» Make Payment` and `Save Trip «include» Login` (authentication required).
- **Fixed `«extend»` Direction:** `View Booking Summary «extend» Book Trip` and `Download Itinerary PDF «extend» View Booking Summary` with proper dashed open arrow pointing *to* the base use case.
- **Added Missing Agency Use Case:** `Assign Tour Guide` for `Admin` (connecting `Admin` to `Tour Guide` trip assignments).

### Practical 03 — Structural Design: Class Diagram & Object Diagram
- **Fixed Class Diagram:**
  - Fixed typos: `+generataltinerary()` → `+generateItinerary()`, `+modifyitinerary()` → `+modifyItinerary()`, `commentdate` → `commentDate`.
  - Added proper **multiplicities** (`1`, `0..*`, `1..*`) on every association.
  - Added `TourGuide` class (previously missing, with `TourGuideUpdate` floating off `TripPlan`!) and connected `TourGuide` `1` — `0..*` `TourGuideUpdate` and `Admin` `1` — `0..*` `Destination` / `TravelPackage` / `Review` / `Booking`.
  - Added `PackageComponent` and `ItineraryDay` composition (`*--`) matching the prototype's customizable packages and day-wise itinerary.
- **Added Missing Object Diagram (Syllabus Requirement):** Concrete runtime snapshot (`rahul : GroupOrganizer`, `goaDest : Destination`, `goaPkg : TravelPackage`, `trip1 : TripPlan`, `bk101 : Booking`, `pay101 : Payment`, `guide1 : TourGuide`, `upd1 : TourGuideUpdate`, `rev1 : Review`, `admin1 : Admin`).

### Practical 04 — System Architecture: Component, Composite, Deployment, Package & Profile Diagrams
- **Fixed Component Diagram:** Replaced the 3 duplicate `«external» Weather API` boxes with the 3 actual external components: `«external» Payment Gateway`, `«external» Maps & Location API`, and `«external» Weather & AI API`. Connected all functional components (`Destination Discovery`, `AI Trip Planner`, `Package Management`, etc.) to `TripMate Database`.
- **Fixed Deployment Diagram:** Corrected `Web Client` node vs artifact, aligned runtime stack (`React + Vite` Web Client, `Node.js + Express` Application Server, `Prisma ORM / SQL` Database Server).
- **Fixed Package Diagram:** Fixed typo `Itenary Planning` → `Itinerary Planning`; removed the invalid two-way dependency between `Data Access Layer` and `External Services` (made `Business Layer` cleanly depend on both).
- **Added Missing Profile Diagram (Syllabus Requirement):** `«profile» TripMateProfile` defining domain stereotypes (`«AgencyEntity»`, `«RestController»`, `«ExternalGateway»`, `«StateTracked»`) extending UML metaclasses.

### Practical 05 — Workflow & State Modeling: Swimlane Activity Diagram & State Machine Diagram
- **Fixed Activity Diagram:** Added **4 Swimlanes** as required by the syllabus (`Traveler / Group Organizer`, `TripMate System`, `Payment Gateway`, `Agency Admin / Tour Guide`); fixed `itenerary` → `itinerary` typo; connected `Rate / Review` cleanly to the Activity Final Node.
- **Fixed State Diagram:** Fixed the final state label (`Trip Confirmed` → `Trip Completed`), eliminated duplicate `Booking Confirmed` / `Trip Confirmed` boxes, and added the `Cancelled` state with `cancelBooking [reason]` transitions from `Booking Created`, `Payment Pending`, and `Booking Confirmed`.

### Practical 06 — Interaction Modeling: Sequence & Communication Diagrams
- **Synchronized Sequence & Communication Diagrams:**
  - Ensured 1:1 message numbering and return arrows (`1`, `1.1`, `2`, `2.1`...) between Sequence Diagrams and Communication Diagrams.
  - Added explicit `Database` return arrows inside the `alt [Payment Successful] / [Payment Failed]` branches.
  - Included `idempotencyKey` in `processPayment()` and `PENDING_PAYMENT` retention on failure, matching Practical 05 and Practical 07.

### Practical 07 — Complex Interactions: Interaction Overview & Timing Diagrams
- **Fixed Interaction Overview Diagram (Booking & Payment):** Aligned retry/failure flow with Practical 05 & 06.
- **Fixed Timing Diagrams (Fig 4 & Fig 5):** Added missing `t0` and `t1` entries in the timeline table so every tick `t0..t13` matches the step waveform; fixed failed payment state on `BookingService` (`Updating Status` → `Awaiting Payment` / `Idle` for retry).

### Practical 08 — Architectural Styles Analysis (Newly Added per Syllabus)
- **Added Complete Practical 08:**
  - Architectural Style: **Layered Modular Architecture with External Service Integration** (Presentation → Application/API → Business Services → Data Access & External Adapters).
  - High-Level Architecture Diagram.
  - Detailed analysis: Benefits (modularity, testability, swappable payment/AI adapters), Challenges (single-process scaling, external API latency), and Comparison with Microservices & Pure Monolith.
