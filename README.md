# Shomoye Idris Mayowa — Portfolio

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

## Add or edit projects

All project cards and their detail views are managed in `js/projects.js`. Add a new object inside the `window.PROJECTS` array, separated from the previous object by a comma.

Use one of these exact category values:

- `Excel`
- `SQL`
- `Power BI`
- `Visualization`
- `Full Projects`
- `Others`

Each project can include:

- `id`: unique identifier
- `title`, `category`, `year`, `description`
- `tools` and `skills`: arrays of labels
- `overview`, `businessProblem`
- `objectives`, `process`, `findings`, `recommendations`: arrays of strings
- `image`: relative path to a screenshot, e.g. `assets/projects/sales-dashboard.png`
- `repository`: GitHub repository URL
- `liveUrl`: optional live demo URL

For a dashboard screenshot, upload an optimized PNG or JPG to `assets/projects/` and enter its relative path in the project's `image` field. If no image is supplied, the site displays a generated visual placeholder. Only publish findings and recommendations that your actual project supports.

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
