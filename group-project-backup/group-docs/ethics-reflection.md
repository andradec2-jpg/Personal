# Ethics Reflection

## 1. Design Impact Analysis

### 1.1 Cultural Impact

#### Positive Impacts

- CanvasGroups helps students from diverse backgrounds coordinate schedules and collaborate effectively.
- Shared calendars support group organization while reducing communication barriers.

#### Negative Impacts

- Students with limited availability may feel disadvantaged during scheduling.
- Differing expectations regarding meeting times and workloads may create conflicts.

#### Mitigations

- Allow users to mark unavailable times without revealing personal details.
- Present multiple scheduling options rather than forcing a single outcome.

---

### 1.2 Economic Impact

#### Positive Impacts

- Students can coordinate meetings using a free academic tool instead of paid scheduling platforms.
- Reduced time spent scheduling meetings improves productivity.

#### Negative Impacts

- Reliable internet access is required to use the system.
- Server hosting and database storage create operational costs.

#### Mitigations

- Design a lightweight application that functions on common student devices.
- Minimize unnecessary storage and processing requirements.

---

### 1.3 Environmental Impact

#### Positive Impacts

- Digital scheduling reduces reliance on physical planners and printed coordination materials.
- Consolidating scheduling into one platform reduces duplicate tools.

#### Negative Impacts

- Database servers consume electricity.
- Long-term storage of calendar information increases resource consumption.

#### Mitigations

- Store only necessary scheduling data.
- Optimize database structures and queries.

---

### 1.4 Global Impact

#### Positive Impacts

- Supports remote collaboration regardless of location.
- Helps coordinate schedules across different time zones.

#### Negative Impacts

- Time conversion errors may cause scheduling confusion.
- Language and localization limitations may affect some users.

#### Mitigations

- Store dates and times using a standardized format.
- Clearly display local times for each user.

---

### 1.5 Public Health Impact

#### Positive Impacts

- Reduces stress associated with coordinating meetings manually.
- Helps students organize workloads and deadlines.

#### Negative Impacts

- Frequent scheduling updates may encourage excessive screen time.
- Students may feel pressure to always appear available.

#### Mitigations

- Allow users to define unavailable periods.
- Encourage reasonable scheduling expectations.

---

### 1.6 Public Safety Impact

#### Positive Impacts

- Facilitates rapid coordination during academic disruptions or emergencies.
- Improves communication about important deadlines and events.

#### Negative Impacts

- Unauthorized access could expose sensitive schedule information.
- Calendar data could reveal routine activity patterns.

#### Mitigations

- Require authentication before accessing calendars.
- Restrict schedule visibility to authorized group members.
- Display only availability information rather than detailed personal event data.

---

### 1.7 Public Welfare Impact

#### Positive Impacts

- Encourages equitable participation in team projects.
- Supports academic success through improved organization.

#### Negative Impacts

- Groups may unintentionally favor members with greater schedule flexibility.
- Availability analysis may not fully account for personal circumstances.

#### Mitigations

- Show several possible meeting times.
- Keep scheduling decisions under user control.

---

### 1.8 Social Impact

#### Positive Impacts

- Encourages collaboration and communication among team members.
- Reduces frustration caused by scheduling conflicts.

#### Negative Impacts

- Repeated scheduling conflicts may cause interpersonal tension.
- Visible availability may create social pressure.

#### Mitigations

- Obfuscate personal schedule details.
- Focus on availability windows rather than private events.

---

## 2. Connecting Ethics to Engineering

### 2.1 Impact: Exposure of Personal Schedule Information

#### Who is Affected

- Students
- Group leaders
- Project teams

#### Potential Harm

- Loss of privacy
- Disclosure of personal commitments
- Unwanted sharing of schedule information

#### Realistic Mitigation

Only availability times should be shared with group members while personal event details remain private.

#### Engineering Influence

- Access control requirements
- Calendar visibility rules
- Database design decisions

#### Traceability

The system requirements specify that user schedules should be visible in an obfuscated form within shared group calendars.

---

### 2.2 Impact: Unfair Scheduling Outcomes

#### Who is Affected

- Students with jobs
- Commuting students
- Students with fixed obligations

#### Potential Harm

- Scheduling inconvenience
- Reduced participation opportunities
- Perceived unfairness within groups

#### Realistic Mitigation

The availability analyzer should provide multiple valid scheduling options rather than selecting only one recommended time.

#### Engineering Influence

- Availability-analysis algorithms
- User interface design
- Acceptance criteria for scheduling features

#### Traceability

The project's availability-analysis functionality identifies mutually available timespans and supports event creation from those timeslots.

---

## 3. AI-Assisted Work

AI was used to assist with formatting and brainstorming ethical impacts. All project-specific impacts, mitigations, and engineering connections were reviewed and revised by the author to ensure they accurately reflect the CanvasGroups project's functionality and requirements.
