# CPS490-02 Final Project: CanvasGroups

> **Document type:** Statement of Work (SoW)  
> **Document status:** Draft  
> **Version:** 1.0  
> **Last updated:** 12/11/26   
>   
> **Professor:** Dr. Nick Stiffler  
> **Pathway:** #2 (Original project)  
> **Team:** #28  
>   
> | Full name | Github username |
> |---|---|
> | Markala Allen-Badgett | mallenbadgett |
> | Meadow Motz | MeadowMotz |
> | Caitlyn Andrade | andradec2-jpg |  

---
---

## 1. Project Definition

### 1.1 Purpose 

University students working on team projects currently rely on simple group messaging to coordinate schedules between team members and organize meetings. However, this is disorganized because the students' schedules and project deadlines all live in different places.

This project aims to facilitate group schedule coordination by centralizing members' availabilities and project deadlines into a single group calendar from which to schedule events. 

### 1.2 Objectives


The project's primary objectives are:

1. Users are authenticated and have their own accounts with group memberships.
2. Users can create, edit, and delete events on a personal calendar.  Other users see only when they are busy, never event details.
3. Groups are user-createable and contain a shared calendar that visually layers all members' schedules and group deadlines.
4. Events and deadlines are createable within personal and group calendars and importable[^omissible] from external applications via ICS.
5. Changes to members, events, and deadlines appear for all group members without a page refresh.

### 1.3 Stakeholders

The stakeholders in this application include:

- **Student users**: the students in project assignment groups who need to coordinate schedules.
- **Course instructors**: the professors who design and administrate group projects.
- **Project sponsor (if they exist)**: the entity that pays for and/or receives the CanvasGroups product.
- **The university**: the school employing the instructor, hosting the course, and receiving tuition from the course's students.
- **Service providers for the application**: any entities that provide resource hosting services for the application, including server and database provisioning.

---

## 2. Scope

### 2.1 In-scope

The CanvasGroups project includes the following work:

- Implementing[^alt-auth] a user authentication API
- Creating and/or extending[^alt-cal] a calendar module, class, and Mongoose schema, in which users can create or save imported[^omissible] events
- Creating a user class or Mongoose schema, which holds group memberships and personal calendar data
- Creating a group class or Mongoose schema, which holds memberships, member permissions[^omissible] [^member-perms], and a shared calendar representation[^shared-data]
- Designing and implementing group availability analysis[^alt-ai] and identification algorithms
- Enabling automatic, asynchronous updates to group member profiles and availabilities within shared group calendars
- Enforcing intra-[^omissible] and extra-group permissions
- Designing user and group management pages with visibility toggles[^omissible] for calendar sources and availability highlights[^proposal-diff] [^diff-highlights]

### 2.2 Out-of-scope

The CanvasGroups project **explicitly excludes** the following work:

- Email and SMS notifications[^proposal-diff] [^diff-notif]
- Integration directly with Canvas
- External subscription calendars, which could automatically update or add events[^no-auto-cal]
- External calendar synchronization
- Mobile or desktop application support

### 2.3 Pathway-Specific Expectation

CanvasGroups uses each required MERN component as follows:

| Component | Role in CanvasGroups |
| --- | ---|
|**MongoDB** | Stores users groups and their availability, along with created events and deadline|
|**Express** | Communicates with React wia HTTP request to acquire calendar field input|
|**React**| Will display users calendar, and comparative availability highlighted features. |
|**Node.js**| Node: Conduct availability analyses and calendar editing, and initiate asynchronous client updates.|

---

## 3. Conditions

### 3.1 Assumptions

This project assumes, but may need confirmation, that:

1. User can manually enter their own events.
2. Any time that does not coincide with an event on a users calendar will be treated as availability. 
3. Groups deadlines will be visible on the calendar and ~not~ treated as a event.
4. ~Group create has a max of 12 members, to resemble the size of large scale group project.~
5. Availability analysis will run over a range of the users pick ("a week", "a month").
6. Live update will be dispatch to all group me and calender events. 


### 3.2 Constraints

This project must satisfy and respect the following constraints:

1. Project must be completed by the final exam period - December 11 
2. CanvasGroups uses the MongoDB, Express, React, and Node.js (MERN) tech stack.
3. CanvasGroups runs as a local development build. MongoDB runs in a Docker container. 
4. CanvasGroups cannot connect to Canvas, so group deadlines must be entered by hand.
5. CanvasGroups is built and tested from a web browser (Chrome and Safari) only 
 
### 3.3 Dependencies

This project depends on the following decisions and resources:

| **ID** | **Dependency** | **Due date** |
|---:|---|---|
| DP1 | GitHub repository access | November 16 |
| DP2 |MongoDB database availability | November 19 |
| DP3 | Team member collaboration |  |
| DP4 | Authentication implementation before scheduling development | November 20 |
| DP5 | Professor feedback on SOW | November 23|
| DP5 |Live updates depend on group memberships, so each change goes only to that group’s members| November 25|
| DP7 | Conflict messages one any push or save | - |


<br/>

---

## 4 Artifacts

### 4.1 Deliverables

The team commits to providing the following artifacts by the submission date:

| **ID** | **Deliverable** | **Description** |
|---:|---|---|
| D1 | Complete CanvasGroups application | Functional app, documentation, and clean repo, delivered as a local development build that runs with Docker and npm |
| D2 | Requirements engineering document | Requirements with IDs, that each link to the test or demo step that verifies it |
| D3 | Application analysis engineering document | A Markdown document diagramming CanvasGroups's interactions and/or data flows. |~
| D4 | Diagram files | All diagram PUML source files and readable images rendered. |
| D5 | Ethics reflection engineering document | An analysis of social and environment impact that is tied to design choices.  |
| D6 | Verification evidence | Results from any test scripts and GUI tests. |
| D7 | Project submission | Final versions are committed and pushed to the docs and code to the group repository.|
| D8 | Application showcase | A live demo of CanvasGroups running locally on a team member's laptop. The demo walks through registration, creating a group, and the layered group calendar.|
| D9 | Test Scripts| Scripts that test user accounts, schemas, calendar availability, and live updates. Testing the any potential bug in the scripts. |
| D10 | Setup Guides| A README section explaining how to clone the repo, set up the workspace, and start/run MongoDB with Docker. Will be able to run both client and server. 

### 4.2 Acceptance Criteria

| **ID** | **Description** |
|---:|---|
| AC1 | Given three users with overlapping availability, the system generates correct meeting and/or possible date recommendations.|
| ~AC 2~ | ~Availability from users in different time zones is converted correctly.~ |
| AC 3 | A user belonging to multiple groups can maintain unique availability schedules for each group. |
| AC 4 | Assignments created by a group owner appear on the shared calendar. |
| AC 5 |  If no common availability exists, the system displays an appropriate conflict message and alternative recommendations. |
| AC 6 | Dynamic calendar with presenting event from and single number|
| AC 7 | A user can create an event that includes multiple users, and the event appears on each attendee's calendar|
| AC 8| When viewing another member's schedule, they see only see busy time spans, never event details.|
| AC 9| A user who is not in a member group cannot view or edit that group calendar|

- *Time zone conversion support was not included in the final implementation scope.*

**Documents and Delivery**
-Each document (D1-D5) is peer-reviewed by another team member.

### 4.3 Enhancements

| **ID** | **Enhancement** | **Description**|
|---:|---|---|
|E1| Calendar Imports| Users can import events from an external calendar app|
|E2| Group member permission | Group owner can manage members and edit event details and deadlines. 
|E3| Calendar visibility toggles | Users can show or hide calendar and user availability highlights on the group calendar|


### 4.4 Risks

| **Risk** | **Effect** | **Plan** |
|---|---|---|
| The availability analysis is harder than expected | The app's main feature is late | Write the test cases first -> show only times when everyone is free |
| Merging work causes bugs or overwrites| The demo and test breaks and debugging takes time| Merge small changes often with review. Communicating with group members any pushes to main repo and add commit message to pushes.  |
| The demo fails on showcase day | The live demo fails | Run demo on all group member devices. Testing demo application through multiple stages.  |

### Note

Due to project time constraints, member removal functionality and time zone conversion support were deffered from the final implementation, and D3 was removed from the final deliverables.

---
---
## 5 Timeline

### 5.1 Milestones

<!--TODO: fill in appropriate functional requirement IDs, add constraint ID's as necessary -->

| **ID** | **Milestone** | **Date** | **Evidence of completion** |
|---:|---|---|---|
| M1 | Project structure | Thursday, Nov. 19th | Repo working tree is populated with the following files: <ul><li>Vite config ([vite.config.js](./client/vite.config.js))</li><li>MongoDB config ([compose.yaml](./server/db/compose.yaml))</li><li>React config ([index.html](./client/index.html) & [main.jsx](./client/main.jsx))</li><li>Package configs ([root](./package.json), [client](./client/package.json), & [server](./server/package.json) package.json's)</li><li>An Express/Node.js template ([main API](./server/api.js) & [routes](./server/routes/))</li><li>Environment variables template ([.env.example](./.env.example))</li><li>A [.gitignore](./.gitignore)</li><li>Structural DELETEME's ([React components](./client/src/components/), [server routes](./server/routes/), & [database schemata](./server/db/models/))</li></ul> |
| M2 | User & group schemata | Monday, Nov. 23rd | In a Mongoose schemata test script: <ul><li>Users are successfully created and edited, properly logged, and align with **FR-[ID]**<!--TODO:users & groups--></li><li>Groups are successfully created and edited, properly logged, and align with **FR-[ID]** <!--TODO--></li><li>Users can successfully join and leave groups</li><li>Users that are not members of a group cannot access the group</li></ul> |
| M3 | Account registration & authentication | Sunday, Nov. 22nd | In an authentication test script: <ul><li>User accounts are registered as normalized bcrypt credentials and/or a user email[^alt-auth]</li><li>Non-unique user emails are rejected in registration.</li><li>Accounts authentication[^alt-auth] successfully returns a JsonWebToken (JWT)</li></ul> |
| M4 | Events & schedule data | Sunday, Nov. 29th | In the updated Mongoose schemata test script: <ul><li>Schedules are initialized on user and group creations</li><li>The content data of user and group schedules align with **FR-[ID]** and **FR-[ID]** <!--TODO:user & group cals--></li><li>Events are succesfully created and saved in their corresponding schedule(s)</li><li>Cross-linked events[^shared-data] appear in their populated schedules (ex: group deadline in personal schedule)</li><li>Populated group schedules obfuscate personal user event data except timespans</li></ul> | 
| M5 | Development frontend | Thursday, Nov. 24th | In the client source files, the functional [React app](./client/src/App.jsx) draft includes the following features for manual GUI testing: <ul><li>Creating and managing users and groups (**M2**)</li><li>Registering and authenticating user accounts (**M3**)</li><li>Rendering and adding events to user and group schedules/calendars (**M4**)</li><li>Placeholders for availability analyses and identification (**M6**)</li></ul> |
| M6 | Availability analysis & scheduling | Thursday, Dec. 3rd | In an analysis test script and manual GUI testing (added to frontend draft): <ul><li>The analyzer function[^alt-ai] successfully returns mutually entirely-available timespans for all member schedules at tolerance level 0</li><li>Analyzer return data identifies timespans with member unavailabilities up to the tolerance level parameter (**FR-[ID]**)<!--TODO:analyzer--></li><li>Analyzer return data does not include member schedules that are specified in the excluded parameter</li><li>Events can be created from availability timespans; the resulting event editor is prepopulated with the selected timespan</li></ul> |
| M7 | Socket.io updates | Wednesday, Nov. 25th | In an editing test script and manual GUI testing (added to frontend draft), the following data asynchronously updates (without refreshing) to all members in a group: <ul><li>Edited user profile data (name, email, etc.) </li><li>New and modified events</li><li>Added or removed group members</li><li>Whole user (account & profile) and group deletions</li></ul> |
| M8 | Full GUI | Friday, Dec. 4th | The frontend GUI is bug-free, organized, and incorporates the following features (consistent with their corresponding milestones and functional requirements): <ol><li>Account registration and authorization pages (**M3**)</li><li>An event creation and modification component (**M4**)</li><li>A dynamic calendar component with layered user schedule(s) and availability analysis highlights (**FR-[ID]**<!--TODO:group cals-->, **FR-[ID]**<!--TODO:highlights-->, **M4**, **M5**)</li><li>A user profile and account modification page with features #2, #3, and **M2**</li><li>A personal calendar management page (**M4**, **FR-[ID]**<!--TODO:user cals-->)</li><li>A group page with features #2, #3, **M2**, **M6**, and **M7**</li></ol> |
| M9 | Extra features[^omissible] | Thursday, Dec. 1st | <ul><li>Calendar toggles</li><li>Calendar imports</li><li>Group member permissions</li></ul> |
| M10 | Project completion | Friday, Dec. 11th | Every other milestone and deliverable is completed, including: <ul><li>The engineering documentation (**D2-6**)</li><li>The complete app, including the frontend, backend, and database source files (**D1**)</li><li>Any implemented enhancements, which must be bug-free and functional (**M9**)</li><li>Testing scripts and their supporting files</li><li>The project submission and app showcase (**D7**, **D8**)</li></ul> |

### 5.2 Schedule

![CanvasGroups Project Gantt Chart](./diagrams/rendered/gantt.png)

### 5.3 Member Work Allocation

<!-- be substantive and specific with work descriptions; add responsibilities as we agree on them -->

| **Member** | **Assigned work** | **Relevant SoW IDs** |
|---|---|---|
| Markala | TBD |  |
| Meadow | TBD |  |
| Caitlyn | TBD |  |

<br/>

---

## 6 Approval

By approving this SoW, the student team (**#28**) and professor agree that it accurately specifies the project description, expectations, and timeline.

| Role | Name | Signature / approval | Date |
|---|---|---|---|
| Student | Markala Allen-Badgett | APPROVED  | November 16, 2026 |
| Student | Meadow Motz | APPROVED |  November 16, 2026 |
| Student | Caitlyn Andrade | APPROVED  |  November 16, 2026 |
| Professor | Dr. Nick Stiffler |  |  |

<br/>

---

## 7 Footnotes

[^omissible]: Item can be omitted in case time runs short. 
[^proposal-diff]: Item differs from initial project proposal.
[^alt-auth]: Authentication method could be bcrypt or UD's Shibboleth authentication service.
[^alt-cal]: Calendars could be a custom class or an adaptation of React's calendar module.
[^member-perms]: Groups may be structured with a group owner/admin, represented by member permissions.
[^shared-data]: Group shared calendars will store pointers instead of copies of member calendars.
[^alt-ai]: Availability analysis could be original algorithm or leverage a GenAI endpoint with a tuned prompt.
[^diff-highlights]: Differing from initial proposal, availability analyses will be represented as dynamic highlights on the shared group calendar.
[^diff-notif]: Differing from initial proposal, email notifications have been omitted to make import support for calendars feasible.
[^no-auto-cal]: Since CanvasGroups assignment deadlines do not automatically sync with source assignments (Canvas), users must manually edit the group deadlines to be in sync.
