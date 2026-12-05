# Shomoye Idris Mayowa - Portfolio

A responsive, light-first personal portfolio for Data Analytics, Business Intelligence and Supply Chain Analytics. Built with HTML, CSS and vanilla JavaScript for GitHub Pages.

## Website structure

```
.
├── index.html
├── css/
│   └── styles.css
├── js/
│   ├── config.js
│   ├── main.js
│   ├── project-loader.js
│   └── projects.js
└── assets/
    ├── cv/          # Optional CV PDF
    └── projects/    # Optional dashboard screenshots
```

## Personalize your website

1. Open `js/config.js`.
2. Add your professional email address.
3. Add your CV PDF to `assets/cv/` and set `cvUrl` to its relative path.
4. Add certificate verification URLs and update completion details only when verified.
5. Your GitHub, LinkedIn, X and YouTube links are configured in this file.

The CV buttons and email contact link stay hidden until you provide those details.

## Project catalogue and automatic discovery

The public repository [AlhNobleman/Data-Analytics-Portfolio](https://github.com/AlhNobleman/Data-Analytics-Portfolio) is the source of truth for completed analytics projects.

The website has two sources of project cards:

- `js/projects.js` contains curated entries for the current projects, including their descriptions, screenshots, findings and links.
- `js/project-loader.js` checks the source repository's top-level folders when the site loads. It reads each folder's README and inspects its files, then adds cards for new projects and detected tool workstreams that are not already listed.

Each project folder is represented in **Full Projects**. Supported tools are also split into their own categories where detected:

- **Excel:** `.xlsx`, `.xlsm`, `.xls` files
- **SQL:** `.sql` files
- **Power BI:** `.pbix` files
- **Visualization:** Tableau `.twb` / `.twbx` files, and Python visualization work described in the README
- **Others:** projects where no supported tool is identified

To publish a new project, create a new folder in the source repository, add a descriptive `README.md` and commit the project files to `main`. Use descriptive filenames and include a dashboard screenshot where possible. The scanner detects supported files and uses the README to build a basic description; the curated catalogue can be updated later when a project needs a more detailed overview, findings, recommendations, a custom preview or a live demo.

See [PORTFOLIO_PUBLISHING_GUIDE.md](https://github.com/AlhNobleman/Data-Analytics-Portfolio/blob/main/PORTFOLIO_PUBLISHING_GUIDE.md) for the folder structure and publishing instructions.

If GitHub's public API is unavailable, the website falls back to the saved catalogue in `js/projects.js`. New folders cannot be discovered during that fallback.

## Add a certification

In `js/config.js`, add an object to `window.CERTIFICATIONS` with `name`, `issuer`, `date` and `verificationUrl`. Leave the verification URL blank until you have a public verification link.

## Publish with GitHub Pages

1. Open the repository: https://github.com/AlhNobleman/AlhNobleman.github.io
2. Go to **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**.
4. Select branch **main** and folder **/(root)**, then save.
5. Wait for the Pages deployment to finish. Your site should be available at https://alhnobleman.github.io.

Every commit to the selected branch updates the published site. You can preview changes locally by opening `index.html` in a browser; for best results, use a small local static server.

## Notes

- No framework or build step is required.
- The site supports mobile navigation, category counts and filters, project search, project detail dialogs, reduced-motion preferences and a light/dark theme toggle.
- The contact form is intentionally omitted until a form service is configured. Email and social links are provided instead.
