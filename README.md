# MindPulse — Student Mental Health Score Predictor

Full-stack machine learning web application that predicts a student's mental health score (`0–10`) from 12 demographic, social media, and daily lifestyle inputs using a scikit-learn Random Forest pipeline served by FastAPI.

## Project Structure

- `main.py` — FastAPI backend serving the UI (`/`) and ML prediction endpoint (`POST /predict`)
- `Mental_Health_Model.pkl` — Trained scikit-learn pipeline (`ColumnTransformer` + `RandomForestRegressor`)
- `index.html`, `style.css`, `script.js` — Responsive frontend UI with live 24-hour routine tracker, radial score gauge, lifestyle breakdown, and recent comparison history
- `ML_Project.ipynb` — Exploratory data analysis, preprocessing, model comparison, and training notebook
- `Student Social Media And Mental Health Impact.csv` — Dataset (`5,000` student records)
- `requirements.txt`, `render.yaml`, `.python-version` — Render deployment configuration

## Run Locally

```bash
pip install -r requirements.txt
uvicorn main:app --reload
```

Open `http://127.0.0.1:8000` in your browser. Interactive API docs are available at `http://127.0.0.1:8000/docs`.

## Deploy on Render

1. Push this repository to GitHub.
2. Go to [Render Dashboard](https://dashboard.render.com/) -> **New +** -> **Web Service** (or **Blueprint** to auto-detect `render.yaml`).
3. Connect your GitHub repository and verify:
   - **Build Command:** `pip install -r requirements.txt`
   - **Start Command:** `uvicorn main:app --host 0.0.0.0 --port $PORT`
4. Click **Deploy Web Service**. Once live, your `.onrender.com` URL serves both the UI and the `/predict` API.
