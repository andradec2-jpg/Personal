# CPS490 Final Project: CanvasGroups

> **Document Type:** Requirements Engineering
> **Document Status:** Draft
> **Version:** 1.1
> **Last Updated:** 12/11/26
> 
> **Professor:** Dr. Nick Stiffler
> **Pathway:** #2 (Original Project)
> **Team:** #28
>
> | Full name | Github username |
> |---|---|
> | Markala Allen-Badgett | mallenbadgett |
> | Meadow Motz | MeadowMotz |
> | Caitlyn Andrade | andradec2-jpg |

---

## 1. System Context

CanvasGroups is a scheduling and coordination system for university students working on group projects. The system 
allows for users to create project groups, maintain group-specific availability schedules, track assignment deadlines, 
and identify mutually available meeting times. 

## 2. Functional Requirements

### User Accounts and Authentication

- **FR-01 -** The system shall allow a new user to register by providing required account information.
*Traceability:* User authentication objective.
- **FR-02 -** The system shall authenticate users before granting access to protected resources. 
*Traceability:* Security and account management.
- **FR-03 -** The system shall allow authenticated users to modify their profile information.
*Traceability:* User account management.

### Group Management

- **FR-04 -** The system shall allow authenticated users to create project groups.
*Traceability:* Group coordination objective.
- **FR-05 -** The system shall allow users to join project groups.
*Traceability:* Group membership management.
- ~**FR-06 -** The system shall allow group owners to remove members from a group.~
~*Traceability:* Group administration.~
*Group membership is established when a group is created. Changes to membership are performed by creating a new group configuration.*
- **FR-07 -** The system shall allow users to belong to multiple groups simultaneously.
*Traceability:* Multiple-group requirement from project proposal.

### Availability Management

- **FR-08 -** The system shall ~allow users to create availability timeslots~ generate user availability from where users do not have events within their personal schedules.
*Traceability:* User availability workflow.  
*Events represent busy time, which can be inverted into available times.*
- **FR-09 -** The system shall allow users to modify availability timeslots.
*Traceability:* Availability maintenance.
- ~**FR-10 -** The system shall maintain separate availability schedules for each group to which a user belongs.~
~*Traceability:* Multiple-group scheduling requirement.~  
*Time did not permit this requirement, but without it, the app still adequately allows availability analysis and scheduling based on group member personal schedules.*
- **FR-11 -** The system shall restrict users from viewing another member's personal schedule details beyond what is 
necessary for scheduling. 
*Traceability:* Privacy requirement identified in project planning.

### Assignment Management

- **FR-12 -** The system shall allow authorized group members to create assignments.
*Traceability:* Assignment and due date workflow.
- **FR-13 -** The system shall allow users to view assignments associated with their groups <u>in both their group and personal schedules</u>.
*Traceability:* Shared project deadline tracking.  
*Viewing group assignments overlaid in personal schedules provides a better user experience by limiting tab-switching to the group calendar.*
- **FR-14 -** The system shall display assignment deadlines <u>alongside obfuscated (**FR-11**) group member schedules</u> on the group calendar. 
*Traceability:* Shared calendar objective.  
*A shared calendar, by definition, includes all group member calendars as well.*

### Availability Analysis and Scheduling

- **FR-15 -** The system shall identify overlapping availability among group members.
*Traceability:* Availability analysis objective.
- ~**FR-16 -** The system shall generate candidate meeting times based on overlapping availability.~
~*Traceability:* Scheduling objective.~  
*Meeting time suggestions necessitate an intelligent algorithm or a GenAI endpoint, but time did not permit the implementation of this feature. **FR-15** adequately presents possible meeting times through availability slots.*
- ~**FR-17 -** The system shall create meetings from selected candidate meeting times.~
~*Traceability:* Meeting scheduling workflow.~  
*Automatically creating events for users violates their free will to create and event or not themselves, and it may generate unwanted events.*
- ~**FR-18 -** The system shall display a conflict notification when no common availability exists.~
~*Traceability:* Scheduling conflict handling.~  
*Since our userbase is small and availability analysis covers the entire calendar frame (month/week/day), this scenario will hardly ever appear. Furthermore, there was no time to implement this feature.*
- ~**FR-19 -** The system shall provide alternative meeting recommendations when complete overlap cannot be found.~
~*Traceability:* Availability conflict resolution.~  
*Once again, time did not permit the implementation of an intelligent algorithm for scheduling suggestions.*

### Calendar Views

- ~**FR-20 -** The system shall provide a shared calendar view for each group.~
~*Traceability:* Shared calendar objective.~
- ~**FR-21 -** The system shall display assignments and meetings within the shared calendar.~
~*Traceability:* Calendar coordination workflow.~

*All of these requirements are covered by **FR-13** and **FR-14**.*

### Asynchronous Updating

- **FR-22 -** The system shall automatically update client data on any change to user or membered group data without requiring a browser refresh.

## 3. Non-Functional Requirements

### Security

- **NFR-01 -** The system shall store passwords using secure hashing.
- **NFR-02 -** The system shall restrict protected functionality to authenticated users.
- **NFR-03 -** The system shall enforce group membership permissions before displaying group information.

### Reliability

- **NFR-04 -** The system shall persist user, group, ~assignment, and availability~ event, and schedule data in MongoDB.  
*Availability data is not stored because it is both dynamic and returned directly to the client.*
- **NFR-05 -** The system shall preserve stored information during normal operation and application restarts.

### Performance

- **NFR-06 -** The scheduling algorithm shall generate ~meeting recommendations~ availability analyses within three seconds for groups 
containing up to twenty members.  
*As mentioned above, meeting recommendations were omitted since availability slots adequately cover this need.*

### Usability 

- **NFR-07 -** The user interface shall clearly distinguish personal schedules from shared group schedules.
- **NFR-08 -** The user interface shall clearly display available ~meeting recommendations~ <u>time slots</u>. 

### Compatibility and Constraints

- **NFR-09 -** The system shall be implemented using MongoDB, Express, React, and Node.js (MERN).
- **NFR-10 -** The system shall operate in a standard web browser without requiring a mobile application.

## 4. Acceptance Criteria

### FR-15 - Overlapping Availability Detection

- Three group members enter overlapping availability.
- The scheduling engine executes.
- A common available interval is identified and displayed.

### ~FR-16 - Meeting Recommendations~

- ~Group members enter availability.~
- ~The system analyzes schedules.~
- ~The system generates one or more candidate meeting times.~

### ~FR-10 - Multiple Group Availability~

- ~A user belongs to multiple groups.~
- ~The user enters different availability for each group.~
- ~Availability data remains independent for each group.~

### FR-14 - Assignment Display

- A group assignment is created.
- Group members open the shared calendar.
- The deadline appears on the calendar.

### ~FR-18 - Scheduling Conflict~

- ~Group members have no common availability.~
- ~The scheduling engine executes.~
- ~The system displays a conflict notification.~

## 5. Assumptions and Unresolved Questions

### Assumptions

- Students will manually enter availability during the intial release.
- ~Users may belong to multiple project groups.~ *(Redundant)*
- ~Availability information can be associated with user-selected time zones.~
- All clients use the same time zone.
- Assignment data will initially be entered manually rather than imported from Canvas.

### Unresolved Questions

- Should regular members be allowed to create assignments, or only group owners?
- Should recurring availability be supported?
- ~Should meeting recommendations consider preferred meeting durations?~
- How should partially available members be ranked when no full overlap exists?

## 6. Traceability

Each requirement is traceable to:

- Project objectives (group scheduling, assignment tracking, availability analysis).
- Scope decisions (shared calendars, multiple groups, scheduling algorithms).
- Stakeholder needs (student project teams and instructors).
- Acceptance criteria defined in the Statement of Work.

Examples:

- **FR-07 -** Multiple group project support.
- **FR-10 -** Group specific availability management.
- **FR-15 -** Availability analysis objective.
- **FR-18 -** Scheduling conflict acceptance criteria.
- **NFR-09 -** MERN pathway requirement.
