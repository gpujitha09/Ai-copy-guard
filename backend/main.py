from fastapi import FastAPI, UploadFile, File, Form
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse, JSONResponse
from pydantic import BaseModel
from similarity import analyze_single_document
from datetime import datetime
import os

app = FastAPI(title="CopyGuard AI", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"]
)

# In-memory session history (no database)
scan_history = []

class TextInput(BaseModel):
    text: str
    label: str = "Document Content"

@app.post("/detect")
async def detect(data: TextInput):
    if not data.text.strip():
        return JSONResponse(status_code=400, content={"error": "Text is required."})

    result = analyze_single_document(data.text)
    result["timestamp"] = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    result["label"] = data.label
    result["text_preview"] = data.text[:100] + "..." if len(data.text) > 100 else data.text

    scan_history.append(result)
    return result

@app.post("/detect-files")
async def detect_files(
    file: UploadFile = File(...)
):
    content = (await file.read()).decode("utf-8", errors="ignore")

    result = analyze_single_document(content)
    result["timestamp"] = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    result["label"] = file.filename
    result["text_preview"] = content[:100] + "..." if len(content) > 100 else content

    scan_history.append(result)
    return result

@app.get("/history")
async def get_history():
    return {"history": scan_history, "total": len(scan_history)}

@app.delete("/clear")
async def clear_history():
    scan_history.clear()
    return {"message": "History cleared successfully"}

frontend_path = os.path.join(os.path.dirname(__file__), "../frontend")
app.mount("/", StaticFiles(directory=frontend_path, html=True), name="frontend")
