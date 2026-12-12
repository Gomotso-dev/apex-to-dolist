# Apex To-Do List

**A Hackathon Project by Team Apex**

Apex To-Do List is a web-based task management application developed by Team Apex. The application aims to help users organise, manage and track their daily tasks through a simple, accessible and user-friendly interface.

## Features

- Task and to-do list management.
- User authentication using Supabase.
- Database integration.
- Responsive user interface.
- Task organisation and tracking.

## Technology Stack

| Technology | Purpose |
|---|---|
| React | Frontend development |
| JavaScript | Application logic |
| Vite | Development and build tooling |
| CSS | User interface styling |
| Supabase | Backend, authentication and database |
| Git & GitHub | Version control and collaboration |
| Vitest | Automated testing |

## Project Structure

```text
apex-to-dolist/
├── frontend/
│   ├── public/
│   ├── src/
│   ├── package.json
│   └── vite.config.js
├── supabase/
│   └── schema.sql
├── App.jsx
├── supabaseClient.js
├── .gitignore
└── README.md
```

## Getting Started

### Prerequisites

- Node.js (LTS recommended)
- npm
- Git
- A Supabase account and project

### Installation

**1. Clone the repository**

```bash
git clone https://github.com/Gomotso-dev/apex-to-dolist.git
```

**2. Navigate into the project**

```bash
cd apex-to-dolist/frontend
```

**3. Install dependencies**

```bash
npm install
```

**4. Configure environment variables**

Create a `.env` file inside the `frontend` directory.

Add your Supabase credentials using the variable names expected by `src/supabaseClient.js`.

For the standard Vite configuration:

```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

Never commit environment files containing actual credentials.

**5. Start the development server**

```bash
npm run dev
```

Open the local URL provided by Vite, usually:

`http://localhost:5173`

## Database Configuration

The project uses Supabase for backend functionality.

The database schema is located at:

`supabase/schema.sql`

Configure the Supabase project and apply the required database schema before running database-dependent features.

## Available Scripts

Run these commands from the `frontend` directory.

| Command | Description |
|---|---|
| `npm run dev` | Start development server |
| `npm run build` | Build production application |
| `npm run lint` | Run code quality checks |
| `npm run preview` | Preview production build |

## Hosting and Deployment

- **Frontend:** Hosting platform to be confirmed.
- **Backend:** Supabase.
- **Source Code:** GitHub.

Production deployment details will be added once hosting is configured.

## Known Issues and Limitations

- Supabase credentials must be configured locally.
- Database-dependent functionality requires the correct schema and permissions.
- Production hosting configuration is still to be documented.
- Further testing and improvements are ongoing.

## Future Improvements

- Expand automated test coverage.
- Improve application performance.
- Enhance user experience.
- Introduce additional task management functionality.
- Configure production deployment.

## Team Apex

Developed collaboratively by a four-member team for a hackathon.

| No. | Team Member |
|---|---|
| 1 | Kgomotso Mohapi |
| 2 | Ntokozo Ngcobo |
| 3 | Amanda Sinegugu Mbata |
| 4 | Nomvelo Tembe |

## Repository

[GitHub – Apex To-Do List](https://github.com/Gomotso-dev/apex-to-dolist)

## License

This project is currently developed for hackathon and educational purposes. No formal licence has been specified.
