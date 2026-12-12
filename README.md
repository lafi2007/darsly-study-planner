# دَرْسلي | Darsly Study Planner

A small, responsive Arabic study planner that helps students organize assignments, keep track of due dates, and see their progress. It runs directly in the browser and does not require an account or a backend.

**Live demo:** Enable GitHub Pages for this repository to publish `index.html` (Settings → Pages → Deploy from a branch → `main` → `/ (root)`). Then add the published URL here.

## Features

- Add, edit, complete, and delete study tasks.
- Organize tasks by subject, due date, and priority.
- Filter tasks and search by title or subject.
- View task counts, completion progress, and a subject summary.
- Export a JSON backup and import it later.
- Responsive right-to-left Arabic interface.
- No build step, package manager, or third-party JavaScript dependency.

## Run locally

1. Download or clone this repository.
2. Open `index.html` in a modern browser.

For local development, you can also run a simple static server from this folder:

```bash
python -m http.server 8000
```

Then open `http://localhost:8000`.

## Data and privacy

Tasks are stored in the browser's `localStorage` on the device and browser where the app is used. They are not sent to a server. Clearing browser site data may remove saved tasks, so use **تصدير البيانات** to keep a backup before clearing data or changing devices. The Google Fonts stylesheet is an optional external font request; the app itself still works with system fonts if it is unavailable.

## Project status

This is an initial, usable version. It is intentionally simple and can be extended with features such as recurring reminders, calendar views, and optional cloud synchronization. Those features are not included yet.

## Contributing

Bug reports and practical improvements are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

Released under the MIT License. See [LICENSE](LICENSE).
