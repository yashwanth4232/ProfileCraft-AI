import json
import os
import re
import time
import traceback
import zipfile
from collections import defaultdict, deque
from io import BytesIO
from pathlib import Path

import fitz
import requests
from docx import Document
from fastapi import FastAPI, File, HTTPException, Request, UploadFile
from fastapi.responses import JSONResponse, StreamingResponse
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field


def load_local_env_file() -> None:
    env_path = Path(__file__).with_name(".env")
    if not env_path.exists():
        return

    for line in env_path.read_text(encoding="utf-8").splitlines():
        clean = line.strip()
        if not clean or clean.startswith("#") or "=" not in clean:
            continue
        key, value = clean.split("=", 1)
        os.environ.setdefault(key.strip(), value.strip().strip('"').strip("'"))


load_local_env_file()

app = FastAPI(title="ProfileCraft AI API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        origin.strip()
        for origin in os.getenv(
            "ALLOWED_ORIGINS",
            "http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173,http://127.0.0.1:4173",
        ).split(",")
        if origin.strip()
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

MAX_FILE_SIZE = 10 * 1024 * 1024
MAX_JSON_BYTES = 1_500_000
MAX_PROMPT_BYTES = 300_000
PDF_TYPES = {"application/pdf"}
DOCX_TYPES = {"application/vnd.openxmlformats-officedocument.wordprocessingml.document"}
IMAGE_TYPES = {"image/png", "image/jpeg"}
ALLOWED_UPLOAD_TYPES = PDF_TYPES | DOCX_TYPES | IMAGE_TYPES
GROQ_API_KEY = os.getenv("GROQ_API_KEY")
GROQ_MODEL = os.getenv("GROQ_MODEL", "llama-3.3-70b-versatile")
RATE_LIMITS = {
    "/api/analyze-resume": (8, 60),
    "/api/generate-portfolio": (6, 60),
    "/api/analyze-portfolio": (8, 60),
    "/api/improve-portfolio": (10, 60),
    "/api/match-job": (10, 60),
    "/api/export-portfolio": (12, 60),
}
rate_limit_buckets: dict[str, deque] = defaultdict(deque)


class PortfolioGenerationRequest(BaseModel):
    draft: dict = Field(..., min_length=1)


class PortfolioReviewRequest(BaseModel):
    portfolio: dict = Field(..., min_length=1)
    targetRole: str = Field(default="AI Engineer", min_length=2, max_length=80)


class PortfolioImproveRequest(BaseModel):
    portfolio: dict = Field(..., min_length=1)
    improvementType: str = Field(..., pattern="^(about|projects|skills)$")
    targetRole: str = Field(default="AI Engineer", min_length=2, max_length=80)


class JobMatchRequest(BaseModel):
    portfolio: dict = Field(..., min_length=1)
    jobDescription: str = Field(..., min_length=20, max_length=20000)


class PortfolioExportRequest(BaseModel):
    portfolioId: str = Field(..., min_length=3, max_length=160)
    portfolio: dict | None = Field(default=None)


THEME_STYLES = {
    "ai-professional": {
        "body": "background:#020617;color:#f8fafc;",
        "hero": "background:#020617;color:#ffffff;",
        "section": "background:#0f172a;color:#e2e8f0;border-color:#1e293b;",
        "accent": "#6ee7b7",
        "card": "background:#1e293b;border-color:#334155;",
        "button": "background:#34d399;color:#020617;",
    },
    "corporate-executive": {
        "body": "background:#f8fafc;color:#0f172a;",
        "hero": "background:#ffffff;color:#0f172a;",
        "section": "background:#ffffff;color:#0f172a;border-color:#e2e8f0;",
        "accent": "#1d4ed8",
        "card": "background:#f8fafc;border-color:#e2e8f0;",
        "button": "background:#1d4ed8;color:#ffffff;",
    },
    "creative-innovator": {
        "body": "background:#fdf4ff;color:#0f172a;",
        "hero": "background:#fae8ff;color:#0f172a;",
        "section": "background:#ffffff;color:#0f172a;border-color:#fae8ff;",
        "accent": "#a21caf",
        "card": "background:#fdf4ff;border-color:#fae8ff;",
        "button": "background:#c026d3;color:#ffffff;",
    },
    "startup-founder": {
        "body": "background:#fffbeb;color:#0f172a;",
        "hero": "background:#fef3c7;color:#0f172a;",
        "section": "background:#ffffff;color:#0f172a;border-color:#fde68a;",
        "accent": "#b45309",
        "card": "background:#fffbeb;border-color:#fde68a;",
        "button": "background:#0f172a;color:#ffffff;",
    },
}


def validate_backend_env() -> None:
    missing = [key for key in ["GROQ_API_KEY"] if not os.getenv(key)]
    if missing:
        app.state.missing_env = missing
        message = (
            "ProfileCraft AI backend is running, but AI endpoints are not configured. "
            f"Missing environment variables: {', '.join(missing)}. "
            "Create backend/.env from backend/.env.example and restart the server."
        )
        print(message)
    else:
        app.state.missing_env = []


@app.on_event("startup")
def validate_startup_environment():
    validate_backend_env()


@app.middleware("http")
async def enforce_request_limits(request: Request, call_next):
    if request.url.path in RATE_LIMITS:
        max_requests, window_seconds = RATE_LIMITS[request.url.path]
        client_host = request.client.host if request.client else "unknown"
        bucket_key = f"{client_host}:{request.url.path}"
        now = time.time()
        bucket = rate_limit_buckets[bucket_key]

        while bucket and now - bucket[0] > window_seconds:
            bucket.popleft()

        if len(bucket) >= max_requests:
            return JSONResponse(
                status_code=429,
                content={"detail": "Too many requests. Please try again shortly."},
            )

        bucket.append(now)

    content_length = request.headers.get("content-length")
    if content_length and int(content_length) > MAX_JSON_BYTES and request.url.path != "/api/analyze-resume":
        return JSONResponse(status_code=413, content={"detail": "Request payload is too large."})

    return await call_next(request)


def ensure_prompt_size(payload: dict) -> None:
    if len(json.dumps(payload, ensure_ascii=False).encode("utf-8")) > MAX_PROMPT_BYTES:
        raise HTTPException(status_code=413, detail="Request content is too large for AI processing.")


def json_script(portfolio: dict) -> str:
    return json.dumps(portfolio, ensure_ascii=False).replace("</", "<\\/")


def safe_list(value):
    return value if isinstance(value, list) else []


def portfolio_owner_name(portfolio: dict) -> str:
    data = portfolio.get("portfolioData", {})
    return data.get("hero", {}).get("name") or "Portfolio Owner"


def build_export_app_js(portfolio: dict) -> str:
    return f"""
import './styles.css';

const portfolio = {json_script(portfolio)};
const data = portfolio.portfolioData || {{}};
const assets = portfolio.assets || {{}};

function list(value) {{
  return Array.isArray(value) ? value : [];
}}

function contactHref(value) {{
  return String(value || '').includes('@') ? `mailto:${{value}}` : value;
}}

function fileList(title, files) {{
  if (!list(files).length) return '';
  return `<div class="card"><h3>${{title}}</h3><ul>${{list(files).map((file) => `<li>${{file.name}}</li>`).join('')}}</ul></div>`;
}}

function renderPortfolio() {{
  const root = document.getElementById('root');
  const profilePhoto = list(assets.profilePhoto)[0]?.name || 'Profile Photo';
  root.innerHTML = `
    <main>
      <section class="hero">
        <div class="hero-grid">
          <div>
            <p class="eyebrow">${{data.hero?.headline || ''}}</p>
            <h1>${{data.hero?.name || ''}}</h1>
            <p class="lead">${{data.hero?.subheadline || ''}}</p>
            <a class="button" href="#contact">${{data.hero?.cta || data.callToAction?.buttonLabel || 'Contact Me'}}</a>
          </div>
          <div class="profile-card">${{profilePhoto}}</div>
        </div>
      </section>

      <section><h2>About</h2><p>${{data.about?.content || ''}}</p><p>${{data.professionalSummary || ''}}</p></section>

      <section>
        <h2>Skills</h2>
        <div class="grid three">${{list(data.skills).map((skill) => `<article class="card"><h3>${{skill.name}}</h3><p>${{[skill.category, skill.level].filter(Boolean).join(' • ')}}</p></article>`).join('')}}</div>
      </section>

      <section>
        <h2>Projects</h2>
        <div class="grid two">${{list(data.projects).map((project) => `<article class="card"><h3>${{project.title}}</h3><p>${{project.description}}</p><strong>${{project.impact || ''}}</strong><div class="chips">${{list(project.technologies).map((tech) => `<span>${{tech}}</span>`).join('')}}</div></article>`).join('')}}</div>
        <div class="grid two">${{fileList('Project Screenshots', assets.screenshots)}}${{fileList('Case Studies', assets.caseStudies)}}</div>
      </section>

      <section>
        <h2>Experience</h2>
        <div class="stack">${{list(data.experience).map((item) => `<article class="card"><h3>${{item.role}}</h3><p>${{[item.company, item.period].filter(Boolean).join(' • ')}}</p><p>${{item.summary || ''}}</p></article>`).join('')}}</div>
      </section>

      <section>
        <h2>Education</h2>
        <div class="grid two">${{list(data.education).map((item) => `<article class="card"><h3>${{item.degree}}</h3><p>${{[item.institution, item.period].filter(Boolean).join(' • ')}}</p><p>${{item.summary || ''}}</p></article>`).join('')}}</div>
      </section>

      <section>
        <h2>Certifications</h2>
        <div class="grid two">${{list(data.certifications).map((item) => `<article class="card"><h3>${{item.name}}</h3><p>${{item.issuer || ''}}</p><p>${{item.summary || ''}}</p></article>`).join('')}}${{fileList('Uploaded Certificates', assets.certificates)}}</div>
      </section>

      <section>
        <h2>Testimonials</h2>
        <div class="grid two">${{list(data.testimonials).map((item) => `<article class="card"><p>${{item.text}}</p><h3>${{item.personName}}</h3><p>${{[item.role, item.company].filter(Boolean).join(', ')}}</p></article>`).join('')}}</div>
      </section>

      <section id="contact">
        <h2>Contact</h2>
        <p>${{data.callToAction?.text || ''}}</p>
        <div class="links">${{Object.entries(data.contact || {{}}).filter(([, value]) => value).map(([label, value]) => `<a class="button" href="${{contactHref(value)}}">${{label}}</a>`).join('')}}</div>
      </section>
    </main>
  `;
}}

renderPortfolio();
""".strip()


def build_export_css(theme: str) -> str:
    styles = THEME_STYLES.get(theme, THEME_STYLES["ai-professional"])
    return f"""
* {{ box-sizing: border-box; }}
html {{ scroll-behavior: smooth; }}
body {{ margin: 0; font-family: Inter, ui-sans-serif, system-ui, sans-serif; {styles["body"]} }}
a {{ color: inherit; text-decoration: none; }}
.hero {{ min-height: 88vh; display: flex; align-items: center; padding: 72px 24px; {styles["hero"]} }}
.hero-grid {{ width: min(1120px, 100%); margin: 0 auto; display: grid; grid-template-columns: 1fr 280px; gap: 48px; align-items: center; }}
.eyebrow {{ color: {styles["accent"]}; text-transform: uppercase; font-weight: 800; font-size: 14px; }}
h1 {{ margin: 16px 0 0; font-size: clamp(44px, 8vw, 78px); line-height: 1; letter-spacing: 0; }}
h2 {{ margin: 0 0 24px; color: {styles["accent"]}; font-size: 32px; }}
h3 {{ margin: 0 0 8px; }}
p {{ line-height: 1.7; opacity: 0.86; }}
.lead {{ max-width: 720px; font-size: 20px; }}
.button {{ display: inline-flex; align-items: center; justify-content: center; min-height: 44px; margin-top: 20px; padding: 12px 18px; border-radius: 8px; font-weight: 800; {styles["button"]} }}
.profile-card {{ display: grid; place-items: center; min-height: 280px; border-radius: 8px; border: 1px solid; {styles["card"]} }}
section {{ padding: 72px 24px; border-top: 1px solid; {styles["section"]} }}
section > * {{ width: min(1120px, 100%); margin-left: auto; margin-right: auto; }}
.grid {{ display: grid; gap: 20px; }}
.two {{ grid-template-columns: repeat(2, minmax(0, 1fr)); }}
.three {{ grid-template-columns: repeat(3, minmax(0, 1fr)); }}
.stack {{ display: grid; gap: 16px; }}
.card {{ border: 1px solid; border-radius: 8px; padding: 22px; {styles["card"]} }}
.chips {{ display: flex; flex-wrap: wrap; gap: 8px; margin-top: 16px; }}
.chips span {{ border-radius: 8px; padding: 6px 10px; background: rgba(0,0,0,0.12); font-size: 12px; font-weight: 700; }}
.links {{ display: flex; flex-wrap: wrap; gap: 12px; }}
@media (max-width: 760px) {{
  .hero-grid, .two, .three {{ grid-template-columns: 1fr; }}
  .hero {{ min-height: auto; }}
}}
""".strip()


def build_export_readme(portfolio: dict) -> str:
    owner = portfolio_owner_name(portfolio)
    description = portfolio.get("portfolioData", {}).get("hero", {}).get("subheadline") or "Generated professional portfolio."
    return f"""# {owner} Portfolio

{description}

## Run Locally

```bash
npm install
npm run dev
```

Portfolio available at:

http://localhost:5173

## Docker

```bash
docker build -t portfolio .
docker run -p 3000:3000 portfolio
```

Portfolio available at:

http://localhost:3000

## Deployment Notes

This is a Vite portfolio project. Build it with `npm run build` and deploy the `dist` folder to any static host such as Netlify, Vercel, Firebase Hosting, or GitHub Pages.
"""


def add_asset_placeholders(zip_file: zipfile.ZipFile, portfolio: dict) -> None:
    assets = portfolio.get("assets", {})
    for group_name, files in assets.items():
        for file_meta in safe_list(files):
            file_name = file_meta.get("name")
            if file_name:
                zip_file.writestr(f"portfolio/assets/{group_name}/{file_name}.txt", f"Placeholder for uploaded asset: {file_name}\n")


def build_portfolio_zip(portfolio_id: str, portfolio: dict) -> BytesIO:
    output = BytesIO()
    theme = portfolio.get("theme", "ai-professional")
    package_json = {
        "name": "generated-profilecraft-portfolio",
        "private": True,
        "version": "1.0.0",
        "type": "module",
        "scripts": {
            "dev": "vite --host 0.0.0.0",
            "build": "vite build",
            "preview": "vite preview --host 0.0.0.0 --port 3000",
        },
        "dependencies": {
            "@vitejs/plugin-react": "^5.0.0",
            "vite": "^7.0.0",
        },
        "devDependencies": {},
    }

    with zipfile.ZipFile(output, "w", zipfile.ZIP_DEFLATED) as zip_file:
        zip_file.writestr("portfolio/package.json", json.dumps(package_json, indent=2))
        zip_file.writestr("portfolio/index.html", '<div id="root"></div><script type="module" src="/src/App.js"></script>')
        zip_file.writestr("portfolio/src/App.js", build_export_app_js(portfolio))
        zip_file.writestr("portfolio/src/styles.css", build_export_css(theme))
        zip_file.writestr("portfolio/src/portfolio-data.json", json.dumps(portfolio, indent=2, ensure_ascii=False))
        zip_file.writestr("portfolio/public/.gitkeep", "")
        zip_file.writestr("portfolio/assets/.gitkeep", "")
        zip_file.writestr("portfolio/vite.config.js", "export default { server: { port: 5173 }, preview: { port: 3000 } };\n")
        zip_file.writestr("portfolio/.env.example", "VITE_PORTFOLIO_ID=" + portfolio_id + "\n")
        zip_file.writestr("portfolio/.gitignore", "node_modules\ndist\n.env\n.DS_Store\n")
        zip_file.writestr(
            "portfolio/Dockerfile",
            "FROM node:22-alpine\nWORKDIR /app\nCOPY package*.json ./\nRUN npm install\nCOPY . .\nRUN npm run build\nEXPOSE 3000\nCMD [\"npm\", \"run\", \"preview\", \"--\", \"--host\", \"0.0.0.0\", \"--port\", \"3000\"]\n",
        )
        zip_file.writestr("portfolio/README.md", build_export_readme(portfolio))
        add_asset_placeholders(zip_file, portfolio)

    output.seek(0)
    return output


def build_generation_prompt(draft: dict) -> str:
    return f"""
You are ProfileCraft AI, an expert portfolio strategist and website content generator.
Generate a complete professional portfolio as strict JSON only. Do not include markdown.

Required JSON schema:
{{
  "hero": {{
    "name": "",
    "headline": "",
    "subheadline": "",
    "cta": ""
  }},
  "about": {{
    "title": "About Me",
    "content": ""
  }},
  "professionalSummary": "",
  "skills": [
    {{"name": "", "level": "Advanced", "category": ""}}
  ],
  "projects": [
    {{"title": "", "description": "", "impact": "", "technologies": []}}
  ],
  "experience": [
    {{"role": "", "company": "", "period": "", "summary": ""}}
  ],
  "education": [
    {{"institution": "", "degree": "", "period": "", "summary": ""}}
  ],
  "certifications": [
    {{"name": "", "issuer": "", "summary": ""}}
  ],
  "testimonials": [
    {{"personName": "", "role": "", "company": "", "text": ""}}
  ],
  "callToAction": {{
    "heading": "",
    "text": "",
    "buttonLabel": ""
  }},
  "contact": {{
    "email": "",
    "github": "",
    "linkedIn": "",
    "portfolioUrl": "",
    "behance": "",
    "dribbble": "",
    "personalWebsite": ""
  }}
}}

Input data:
{json.dumps(draft, ensure_ascii=False)}

Rules:
- Use the resume text as the primary truth source.
- Incorporate manualFields, testimonials, socialLinks, and asset metadata when present.
- If specific projects are unclear, infer polished project entries from the resume without inventing employers.
- Keep all copy concise, recruiter-friendly, and suitable for the selected theme.
- Return valid JSON only.
""".strip()


def build_portfolio_review_prompt(portfolio: dict, target_role: str) -> str:
    return f"""
You are ProfileCraft AI Portfolio Advisor, an expert recruiter, ATS analyst, and technical portfolio coach.
Analyze this generated portfolio against the target role: {target_role}.
Use concise reasoning, but return strict JSON only.

Required JSON schema:
{{
  "portfolioScore": 0,
  "atsScore": 0,
  "roleMatchScore": 0,
  "targetRole": "{target_role}",
  "categoryScores": {{
    "professionalism": 0,
    "technicalDepth": 0,
    "projectQuality": 0,
    "recruiterAppeal": 0,
    "completeness": 0,
    "personalBranding": 0
  }},
  "strengths": [""],
  "recommendations": [""],
  "atsSuggestions": [""],
  "weaknesses": [""],
  "missingSkills": [""],
  "summary": "",
  "analysisDate": ""
}}

Evaluation rules:
- Score all values from 0 to 100.
- Analyze resume/sourceDraft, generated portfolio, skills, projects, experience, certifications, social links, assets, and testimonials.
- Make recommendations actionable and specific.
- ATS suggestions should focus on keyword density, role alignment, sections, certifications, and measurable impact.
- Missing skills must be role-specific for {target_role}.
- Keep arrays to 3-7 concise items each.
- Return valid JSON only.

Portfolio:
{json.dumps(portfolio, ensure_ascii=False)}
""".strip()


def build_portfolio_improvement_prompt(portfolio: dict, improvement_type: str, target_role: str) -> str:
    section_map = {
        "about": "about section and professional summary",
        "projects": "project descriptions, impact statements, and technologies",
        "skills": "skills section grouping, naming, and role alignment",
    }
    section = section_map.get(improvement_type, "portfolio content")

    return f"""
You are ProfileCraft AI Portfolio Advisor.
Rewrite only the {section} for a portfolio targeting {target_role}.
Return strict JSON only.

Required JSON schema:
{{
  "portfolioDataUpdates": {{}},
  "changeSummary": ""
}}

Rules:
- Preserve truthfulness from sourceDraft/resume data.
- Do not invent employers, degrees, certifications, links, or repositories.
- Improve recruiter appeal, specificity, measurable impact, ATS keywords, and clarity.
- Return only fields that should be merged into portfolio.portfolioData.
- For "about", include "about" and "professionalSummary" when useful.
- For "projects", include a full updated "projects" array.
- For "skills", include a full updated "skills" array.

Portfolio:
{json.dumps(portfolio, ensure_ascii=False)}
""".strip()


def build_job_match_prompt(portfolio: dict, job_description: str) -> str:
    return f"""
You are ProfileCraft AI Recruiter Match Engine.
Compare the candidate portfolio against this job description and return strict JSON only.

Required JSON schema:
{{
  "matchScore": 0,
  "matchedSkills": [""],
  "missingSkills": [""],
  "recommendedSkills": [""],
  "matchSummary": "",
  "senioritySignal": "",
  "riskNotes": [""]
}}

Rules:
- matchScore must be 0-100.
- matchedSkills should be skills/technologies clearly present in the portfolio.
- missingSkills should be important job-description requirements not found.
- recommendedSkills should be practical additions that would improve fit.
- Keep arrays to 3-8 concise items each.
- Do not invent evidence.

Job Description:
{job_description}

Portfolio:
{json.dumps(portfolio, ensure_ascii=False)}
""".strip()


def extract_json_object(raw_text: str) -> dict:
    cleaned = raw_text.strip()
    cleaned = re.sub(r"^```(?:json)?", "", cleaned).strip()
    cleaned = re.sub(r"```$", "", cleaned).strip()

    try:
        return json.loads(cleaned)
    except json.JSONDecodeError:
        match = re.search(r"\{.*\}", cleaned, flags=re.DOTALL)
        if not match:
            raise
        return json.loads(match.group(0))


def request_groq_content(prompt: str) -> dict:
    if not GROQ_API_KEY:
        raise HTTPException(
            status_code=503,
            detail=(
                "Groq is not configured. Create backend/.env from backend/.env.example, "
                "set GROQ_API_KEY, and restart the backend."
            ),
        )

    payload = {
        "model": GROQ_MODEL,
        "messages": [
            {
                "role": "user",
                "content": prompt,
            }
        ],
        "temperature": 0.7,
    }
    if len(json.dumps(payload, ensure_ascii=False).encode("utf-8")) > MAX_PROMPT_BYTES:
        raise HTTPException(status_code=413, detail="Request content is too large for AI processing.")

    print("GROQ_MODEL:", GROQ_MODEL)
    print("Prompt length:", len(prompt))

    try:
        response = requests.post(
            "https://api.groq.com/openai/v1/chat/completions",
            headers={
                "Authorization": f"Bearer {GROQ_API_KEY}",
                "Content-Type": "application/json",
            },
            json=payload,
            timeout=60,
        )
    except requests.RequestException as exc:
        traceback.print_exc()
        raise HTTPException(status_code=502, detail="Unable to reach Groq API.") from exc

    print("Groq status:", response.status_code)
    if response.status_code != 200:
        print(response.text)
        raise HTTPException(status_code=502, detail=response.text)

    try:
        response_json = response.json()
        generated_text = response_json["choices"][0]["message"]["content"]
        return extract_json_object(generated_text)
    except (KeyError, IndexError, json.JSONDecodeError, requests.JSONDecodeError) as exc:
        print(f"Groq response parsing failed for body: {response.text}")
        traceback.print_exc()
        raise HTTPException(status_code=502, detail="Groq returned an invalid portfolio response.") from exc


def extract_pdf_text(file_bytes: bytes) -> str:
    text_parts = []

    with fitz.open(stream=file_bytes, filetype="pdf") as document:
        for page in document:
            text_parts.append(page.get_text())

    return "\n".join(text_parts).strip()


def extract_docx_text(file_bytes: bytes) -> str:
    document = Document(BytesIO(file_bytes))
    paragraphs = [paragraph.text for paragraph in document.paragraphs if paragraph.text.strip()]

    table_text = []
    for table in document.tables:
        for row in table.rows:
            for cell in row.cells:
                if cell.text.strip():
                    table_text.append(cell.text)

    return "\n".join([*paragraphs, *table_text]).strip()


def detect_file_type(file: UploadFile) -> str:
    extension = Path(file.filename or "").suffix.lower()

    if file.content_type not in ALLOWED_UPLOAD_TYPES and extension not in {".pdf", ".docx", ".png", ".jpg", ".jpeg"}:
        raise HTTPException(status_code=400, detail="Unsupported file type.")

    if file.content_type in PDF_TYPES or extension == ".pdf":
        return "pdf"

    if file.content_type in DOCX_TYPES or extension == ".docx":
        return "docx"

    raise HTTPException(status_code=400, detail="Only PDF and DOCX files are supported.")


@app.get("/health")
def health_check():
    missing = getattr(app.state, "missing_env", [])
    return {
        "status": "ok" if not missing else "configuration_required",
        "missingEnvironmentVariables": missing,
    }


@app.post("/api/analyze-resume")
async def analyze_resume(file: UploadFile = File(...)):
    file_type = detect_file_type(file)
    file_bytes = await file.read()

    if len(file_bytes) > MAX_FILE_SIZE:
        raise HTTPException(status_code=400, detail="Resume file size must be 10 MB or less.")

    try:
        if file_type == "pdf":
            resume_text = extract_pdf_text(file_bytes)
        else:
            resume_text = extract_docx_text(file_bytes)
    except Exception as exc:
        raise HTTPException(status_code=422, detail="Could not extract text from this resume.") from exc

    if not resume_text:
        raise HTTPException(status_code=422, detail="No readable text was found in this resume.")

    return {
        "fileName": file.filename,
        "fileType": file_type,
        "resumeText": resume_text,
    }


@app.post("/api/generate-portfolio")
async def generate_portfolio(request: PortfolioGenerationRequest):
    ensure_prompt_size(request.draft)
    generated_content = request_groq_content(build_generation_prompt(request.draft))

    return {
        "model": GROQ_MODEL,
        "portfolioData": generated_content,
        "generatedContent": generated_content,
    }


@app.post("/api/analyze-portfolio")
async def analyze_portfolio(request: PortfolioReviewRequest):
    ensure_prompt_size(request.portfolio)
    review = request_groq_content(build_portfolio_review_prompt(request.portfolio, request.targetRole))

    return {
        "model": GROQ_MODEL,
        "analysis": {
            **review,
            "targetRole": review.get("targetRole") or request.targetRole,
        },
    }


@app.post("/api/improve-portfolio")
async def improve_portfolio(request: PortfolioImproveRequest):
    ensure_prompt_size(request.portfolio)
    improvement = request_groq_content(
        build_portfolio_improvement_prompt(request.portfolio, request.improvementType, request.targetRole)
    )

    return {
        "model": GROQ_MODEL,
        "improvement": improvement,
    }


@app.post("/api/match-job")
async def match_job(request: JobMatchRequest):
    if not request.jobDescription.strip():
        raise HTTPException(status_code=400, detail="Job description is required.")
    ensure_prompt_size({"portfolio": request.portfolio, "jobDescription": request.jobDescription})

    match = request_groq_content(build_job_match_prompt(request.portfolio, request.jobDescription))

    return {
        "model": GROQ_MODEL,
        "match": match,
    }


@app.post("/api/export-portfolio")
async def export_portfolio(request: PortfolioExportRequest):
    if not request.portfolio:
        raise HTTPException(status_code=400, detail="Generated portfolio data is required for export.")
    ensure_prompt_size(request.portfolio)

    zip_buffer = build_portfolio_zip(request.portfolioId, request.portfolio)

    return StreamingResponse(
        zip_buffer,
        media_type="application/zip",
        headers={"Content-Disposition": 'attachment; filename="portfolio.zip"'},
    )
