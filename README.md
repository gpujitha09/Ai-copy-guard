# CopyGuard AI — Copy-Paste Detection System

## Project Structure
```
copy-paste-detector/
├── backend/
│   ├── main.py          # FastAPI server
│   └── similarity.py    # AI detection logic
├── frontend/
│   └── index.html       # Web UI (open in browser)
└── requirements.txt
```

## Setup & Run

### 1. Install dependencies
```bash
pip install fastapi uvicorn python-multipart
```

### 2. Start the backend
```bash
cd backend
uvicorn main:app --reload --port 8000
```

### 3. Open the frontend
Open `frontend/index.html` in your browser.

## Features
- Text input or file upload (.txt, .py, .js, .java, .cpp, .md)
- 3-algorithm detection: Exact Match + Word Overlap + Semantic Similarity
- Session history (in-memory, no database)
- Verdict badges: Original / Suspicious / Likely Copied / Plagiarized
- Matched phrases highlighted
- Works for academic text, code, and documents

## Algorithms Used
| Algorithm | Weight | Best For |
|---|---|---|
| Sequence Matcher (Exact) | 40% | Direct copy-paste |
| Jaccard Similarity | 30% | Word-level overlap |
| TF-IDF Cosine | 30% | Semantic similarity |

## Verdict Thresholds
| Score | Verdict |
|---|---|
| 0–20% | ✅ Original |
| 21–50% | ⚠️ Suspicious |
| 51–80% | 🔴 Likely Copied |
| 81–100% | ❌ Plagiarized |
