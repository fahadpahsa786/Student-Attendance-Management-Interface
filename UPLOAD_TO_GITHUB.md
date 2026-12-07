# Upload SAMS to GitHub

## 1. Create the repository on GitHub

1. Go to https://github.com/new
2. Repository name: `student-attendance-management-system`
3. Leave it empty (no README / .gitignore / licence) — this project already has them
4. Create repository

## 2. Push from this folder

```bash
cd student-attendance-management-system
git init
git add .
git commit -m "Student Attendance Management System (SAMS)"
git branch -M main
git remote add origin https://github.com/<your-username>/student-attendance-management-system.git
git push -u origin main
```

Replace `<your-username>` with your GitHub username.

## 3. Run it after cloning

```bash
git clone https://github.com/<your-username>/student-attendance-management-system.git
cd student-attendance-management-system
npm install
npm run dev
```

Sign in with a demo account: `admin@school.edu` / `admin123` or `teacher@school.edu` / `teacher123`.

## 4. (Optional) Deploy

- **Vercel:** import the GitHub repo, framework preset Vite, build command `npm run build`, output directory `dist`.
- **Netlify:** same build command and output directory; add your Firebase variables in Site settings → Environment variables if you use Firebase.
