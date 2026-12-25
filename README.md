# MessWise

## Contents

1. [Project name and description](#1-project-name-and-description)
2. [Features and functionality](#2-features-and-functionality)
3. [Technologies used](#3-technologies-used)
4. [Application architecture](#4-application-architecture)
5. [Setup and installation instructions](#5-setup-and-installation-instructions)
6. [Instructions to run the application](#6-instructions-to-run-the-application)
7. [Screenshots](#7-screenshots)
8. [AI development experience with Code0](#8-ai-development-experience-with-code0)
9. [Specific tasks where I used Code0](#9-specific-tasks-where-i-used-code0)

Also: [Known limitations](#known-limitations)

## 1. Project name and description

**Project name:** MessWise

**Description:** a hostel mess app that predicts how many students will eat each meal, so the kitchen can waste less food.

Hostel kitchens often cook without knowing how many students will come. In MessWise, students say whether they will eat, and the manager sees a predicted headcount for each meal.

**Deployment link:** https://messwise-bpdo.onrender.com (the first login can take about a minute, because the free server sleeps when idle)

> All data shown here is generated sample data, not real hostel data.

## 2. Features and functionality

**Students**

- Register, log in and log out. There is no limit on the number of students
- See the menu for today and the next 6 days
- Answer Yes or No for each meal, and change the answer later
- Rate recent meals from 1 to 5, with an optional comment

**Mess manager**

- See the Yes count, how many students have answered, and the predicted attendance
- Get a warning when fewer than 80% of students have answered
- Compare the forecast with a simple recent average
- See food waste for the last 30 days
- Log actual attendance and food waste. The count cannot be higher than the number of registered students
- Add, edit and delete menus

### How the forecast works

The server uses **multiple linear regression**, written in plain JavaScript in [`regression.js`](server/src/utils/regression.js). It learns from three things: the weekday, the meal type and the number of Yes answers.

1. **Measure:** the oldest 80% of attendance logs are used to train, and the newest 20% to test.
2. **Compare:** the regression is compared with the average of the last 7 training meals of the same type.
3. **Predict:** the regression is then trained again on all the history to predict the chosen meal.
4. **Limit:** a prediction is never below 0 or above the number of registered students.

Result on the sample data (24 December 2026):

| Method | Average error (MAE) |
|---|---|
| Linear regression | **2.08 students** |
| Recent average | 4.61 students |

The regression error was about 55% lower. This does **not** prove the same accuracy in a real hostel, because the sample attendance was generated from the RSVP answers.

## 3. Technologies used

| Part | Used |
|---|---|
| Frontend | React 19, React Router, Axios, Recharts |
| Backend | Node.js, Express 5, express-validator |
| Database | MongoDB with Mongoose |
| Security | JWT login tokens, bcrypt password hashing, role checks |
| Testing | Jest, Supertest, mongodb-memory-server, React Testing Library |
| Hosting | Render, MongoDB Atlas |
| AI tool | Code0 (CodeZero) extension in VS Code |

## 4. Application architecture

```mermaid
flowchart LR
  A[React app] -->|HTTP and JWT| B[Express routes]
  B --> C[Login, role and input checks]
  C --> D[Controllers]
  D --> E[Services]
  E --> F[Mongoose models]
  F --> G[(MongoDB)]
  E --> H[Regression and MAE]
```

```text
client/src/
  api/          calls to the server
  components/   reusable parts, such as charts and forms
  context/      login state
  pages/        student, manager, login and register pages
  routes/       pages protected by role
server/
  seed.js       creates the sample data
  src/
    routes/       API addresses and input rules
    middleware/   login, role, validation and error handling
    controllers/  read the request and send the reply
    services/     main logic, including the forecast
    models/       database rules
    utils/        dates, JWT, regression and MAE
    tests/        automatic tests
```

### Where it runs

| Part | Hosted on |
|---|---|
| React pages | Render static site |
| Express API | Render web service |
| Database | MongoDB Atlas |

Passwords and keys are kept in environment variables, not in the code. Atlas accepts connections only from listed addresses.

### API

All addresses start with `/api`. Every address except register and login needs a login token.

| Method | Address | Who | What it does |
|---|---|---|---|
| POST | `/auth/register` | Anyone | Creates a student account |
| POST | `/auth/login` | Anyone | Returns a login token |
| GET | `/auth/me` | Logged in | Returns the current user |
| GET | `/menu?from=&to=` | Logged in | Lists menus |
| GET | `/menu/:id` | Logged in | Returns one menu |
| POST, PUT, DELETE | `/menu`, `/menu/:id` | Manager | Adds, edits or deletes a menu |
| POST | `/rsvp` | Student | Saves a Yes or No answer |
| GET | `/rsvp/me` | Student | Lists the student's answers |
| GET | `/rsvp/summary?date=` | Manager | Counts answers for each meal |
| POST | `/ratings` | Student | Saves a rating |
| GET | `/ratings/me?from=&to=` | Student | Lists the student's ratings |
| GET | `/ratings` | Manager | Returns average ratings |
| GET | `/forecast?date=&mealType=` | Manager | Returns predictions and errors |
| GET, POST | `/manager/attendance` | Manager | Lists or saves attendance and waste |

Errors use one format, for example:

```json
{ "error": { "message": "Login required" } }
```

## 5. Setup and installation instructions

You need **Node.js 22.12 or newer** and a **MongoDB** database (a free MongoDB Atlas cluster or a local one).

**1. Get the code and install the packages**

```bash
git clone https://github.com/8-Ayush-8/messwise.git
cd messwise/server
npm install
cd ../client
npm install
cd ..
```

**2. Create the settings files**

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

**3. Edit `server/.env`**

| Setting | Meaning |
|---|---|
| `PORT` | Server port. The default is 5001 |
| `MONGO_URI` | Your MongoDB connection link |
| `JWT_SECRET` | A long random text used to sign login tokens |
| `MANAGER_PASSWORD` | Optional. A private password for the sample manager account, used by `node seed.js` |

You can create a secret with:

```bash
node -e 'console.log(require("crypto").randomBytes(32).toString("hex"))'
```

`.env` files are ignored by Git. Never commit them.

**4. Add the sample data**

```bash
cd server
node seed.js
```

This creates 1 manager, 60 students, 97 days of menus, RSVPs, ratings and 90 days of attendance.
To move the dates forward later, run `node seed.js --reset`. **This deletes all MessWise data in that database first.**

**A private manager password.** Before seeding a database for a public demo, set `MANAGER_PASSWORD` to at least 12 characters (and at most 72 bytes). Only the manager account uses it; students keep the demo password. It is never printed. If it is set but too short or too long, the script stops without changing anything. If it is not set, the manager uses the demo password too. On a database that already has data, a new value takes effect only with `node seed.js --reset`.

## 6. Instructions to run the application

### Use the live app

Open https://messwise-bpdo.onrender.com. Nothing needs to be installed. You can create a student account on the login page.

### Run it on your computer

Finish the setup in section 5 first. Use two terminals, both starting in the `messwise` folder.

```bash
# Terminal 1
cd server
node src/server.js
```

```bash
# Terminal 2
cd client
npm run dev
```

Open http://localhost:5173 and log in with a demo account:

| Role | Email | Password |
|---|---|---|
| Student | `student01@messwise.test` | `....` |
| Manager | `manager@messwise.test` | `....` |

`node seed.js` prints the demo password in the terminal when it finishes. If you set `MANAGER_PASSWORD`, use that for the manager instead. These accounts are for demos only.

### Run the tests

```bash
# from the messwise folder
(cd server && npm test)
(cd client && npm test)
```

- **Server:** 123 tests for login, roles, date rules, input checks, sample data and the forecast. They use a temporary database, so real data is never changed. The first run downloads this test database and is slower.
- **Client:** 33 tests for login, protected pages, RSVP and the dashboard.

## 7. Screenshots

**Manager: predicted attendance**

![Manager dashboard with RSVP counts and predicted attendance](docs/screenshots/manager-dashboard.png)

**Student: menu and RSVP**

![Student page with meals and Yes or No buttons](docs/screenshots/student-menu.png)

**Manager: forecast accuracy**

![Line chart comparing actual attendance, regression and recent average](docs/screenshots/forecast-accuracy.png)

**Manager: food waste**

![Bar chart of food waste per day in kilograms](docs/screenshots/food-waste.png)

## 8. AI development experience with Code0

I used the **Code0 (CodeZero)** extension in VS Code to plan, write and test the project. Inside Code0, I used a free OpenRouter model for the plan and project setup, and Claude Sonnet 5.6 for the rest. I also used Claude chat for guidance, writing prompts, reviewing plans and code, and drafting this README.

**How I worked with it**

1. I described one part of the app and asked for a plan first.
2. I read the plan and approved it only when it matched what I wanted.
3. When Code0 asked for permission, I looked at the file or command before allowing it.
4. I ran the tests and tried the app in the browser before saving the work to GitHub.

**What worked well:** Code0 was fast at repeated work, such as routes, input checks and tests. It also explained risks in its plans and stopped to ask me when the project was on a different branch from the one in my request.

**What I had to watch:** its first plan let anyone register as a manager, and it once tried to save a file outside my project. AI output still needs to be checked.

## 9. Specific tasks where I used Code0

These are five tasks, with how Code0 helped, what I checked and the result.

### Task 1: Planning the app

- **How it helped:** Code0 turned my idea into folders, database models, an API list and 14 tasks.
- **What I checked:** I reviewed the first plan with help from Claude chat. Anyone could register as a manager, and the forecast used only the day number.
- **Outcome:** Code0 revised the plan. Registration always creates a student, and the forecast uses weekday, meal type and RSVPs.

### Task 2: Server base and forecast maths

- **How it helped:** Code0 wrote the login checks, error handling, regression and MAE code.
- **What I checked:** I rejected a file that would have been saved outside my project. The maths was tested with a known rule: 10 + 5 + 6 + (0.5 × 40) = 41, and the code returned 41.
- **Outcome:** the regression found the known rule correctly.

![Known answer check for the regression and MAE](docs/screenshots/code0-maths-check.png)

### Task 3: Debugging the tests

- **How it helped:** every database test failed at first. Code0 found that Jest could not run the way the MongoDB driver loads the `os` module.
- **What I checked:** the change affected only the test helper, not the app.
- **Outcome:** a one-line fix in [`helpers/db.js`](server/src/tests/helpers/db.js) made the tests pass.

![The change that fixed the database tests](docs/screenshots/code0-debug-fix.png)

### Task 4: Forecast API and dashboard

- **How it helped:** Code0 built the forecast API, the charts and the student and manager pages. It also noticed that upcoming meals in the sample data had too few answers, which made predictions too low.
- **What I checked:** I asked for the model to be trained again on all the history before predicting, and I checked both pages in the browser.
- **Outcome:** the sample data was corrected, and the dashboard now warns when too few students have answered.

![The forecast change I asked for in the plan](docs/screenshots/code0-forecast-change.png)

### Task 5: Hostel size from the database

- **How it helped:** the hostel size was fixed at 60 in the code. I asked Code0 to use the number of registered students instead. It changed the attendance check, the forecast limit and the dashboard, and added tests.
- **What I checked:** I read the plan before approving it and ran all the tests. In the browser, 62 was refused when there were 61 students. After I registered one more student, the dashboard total changed from 61 to 62.
- **Outcome:** all 118 server tests and 31 client tests at that stage passed, and the limit now grows with registrations.

## Known limitations

- The data is generated. Real hostel data is needed to know the true accuracy.
- The forecast can be too low when few students have answered.
- Only registered students are counted, so a meal eaten by unregistered guests cannot be logged above that number.
- The app does not know meal times, so a student can still answer for a meal already served today.
- If a weekday never appears in the history, the forecast treats it like a Sunday.
- The login token is kept in `sessionStorage`, which could be read by a harmful script on the page.
- There is no limit on repeated login attempts.
- The sample students share one demo password that is in the source code, so they must only be used with sample data.
- The live demo runs on a free server that sleeps when idle, so the first login can be slow.

## License

[MIT](LICENSE)
