# Setting up accounts and teams

The app works without any of this. Projects are then saved only in the browser.

Accounts use the same Supabase project as Design Challenge Studio. One account, team, class and instructor approval works in both apps. Projects are kept apart.

Do the steps in this order.

1. **Check the first app.** `schema.sql` to `005_images.sql` from Design Challenge Studio must already have been run in the Supabase project.
2. **Add the tables.** In Supabase, open SQL Editor, start a new query, paste all of `supabase/001_studio.sql` and run it once. It only adds tables whose names start with `studio_` and a private picture store called `studio`. If any part fails, nothing is changed.
3. **Allow the web address.** Under Authentication, URL Configuration, add this site's address to Redirect URLs. Without it, links in sign-up and password emails open the other app.
4. **Check `config.js`.** It holds the project's web address and its *publishable* key, which is meant to be public. Never put a secret key in it.
5. **Upload the app files.**

## Who can see what

| Person | Can do |
|---|---|
| Team member | Read and change everything in the team's projects |
| Instructor | Read and comment on projects of teams in their class, in both apps |
| Anyone else | Nothing |

Entering a class code gives the instructor access to all of that team's projects in both apps. Leaving the class ends it.

## Limits

- 100 pictures in a project, each at most 300 KB
- 3000 pictures in the two apps together. This keeps them inside the 1 GB of storage in Supabase's free plan.
- 50 projects in a team, 3000 cards and 2000 comments in a project

## Tests

Start a web server in this folder and open these pages. They run on a temporary database in the browser and never touch the real one. They need an internet connection.

- `tests/rules.html`: who can read and change what
- `tests/app.html`: several people using the app at the same time
