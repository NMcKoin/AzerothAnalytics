# ⚔️ Azeroth Analytics

**Explore the auction house. Understand the market. Forecast what comes next.**

Azeroth Analytics is a World of Warcraft auction-house analysis application built with **React, FastAPI, and machine learning**. It brings historical lowest-buyout prices, market exploration, and forecasting tools together in one dashboard.

![Python](https://img.shields.io/badge/Python-Backend-3776AB?logo=python&logoColor=white) ![FastAPI](https://img.shields.io/badge/FastAPI-API-009688?logo=fastapi&logoColor=white) ![React](https://img.shields.io/badge/React-Frontend-149ECA?logo=react&logoColor=white) ![scikit-learn](https://img.shields.io/badge/scikit--learn-ML-F7931E?logo=scikitlearn&logoColor=white) ![SQLite](https://img.shields.io/badge/SQLite-Database-003B57?logo=sqlite&logoColor=white)

---

## ✨ Features

| Feature | What it does |
| --- | --- |
| 🔎 **Item Search** | Find items and jump into their market analysis. |
| 🧭 **Market Explorer** | Browse and filter items by class and subclass. |
| 📈 **Auction Analysis** | View historical lowest-buyout prices and forecast charts. |
| 🤖 **Three Forecasting Models** | Compare Linear Regression, Random Forest, and Neural Network predictions. |
| 🎯 **Prediction Intervals** | See estimated 90% ranges around future price predictions. |
| 💰 **Market Recommendations** | View BUY, SELL, or HOLD signals based on forecast price changes. |
| ⭐ **Item of the Day** | Discover a featured item and explore its market data. |

## 🖥️ Application Preview

The application uses a World of Warcraft-inspired dark-and-gold interface with a searchable Home page, Market Explorer, and detailed Auction Analysis dashboard.
### Home Page
> ![App.jsx (Home Page)](screenshots/image.png)

### Market Explorer
  ![MarketExplorer.jsx(MarketExplorer)](screenshots/image-1.png)

### Auction Analysis
  ![AuctionAnalysis.jsx(Historical&ForecastChart)](screenshots/image-2.png)

## 🧠 How Forecasting Works

1. Auction-house data is collected and stored as historical market snapshots in SQLite.
2. Each model trains on an item's **lowest-buyout** price history.
3. The backend generates seven future price estimates.
4. Historical holdout testing provides **MAPE** and a derived historical accuracy score.
5. Historical backtesting errors are used to estimate **90% prediction intervals**.

| Model | Approach |
| --- | --- |
| **Linear Regression** | Projects a linear trend in historical prices. |
| **Random Forest** | Uses an ensemble of decision trees. |
| **Neural Network** | Uses an MLP trained on scaled data. |

> [!NOTE]
> Prediction intervals are **estimates**, not guarantees. The 90% target has not been independently validated as achieved coverage. Predictions and market recommendations are informational, not assured outcomes.

## 🛠️ Tech Stack

**Backend:** Python · FastAPI · SQLAlchemy · SQLite · scikit-learn · NumPy · APScheduler  
**Frontend:** React · JavaScript · Vite · Axios · Recharts · CSS  
**Data:** Blizzard World of Warcraft API

## 🚀 Run Locally

### Prerequisites

- Python 3.12 (project development environment)
- Node.js and npm
- Access to the Blizzard API and any credentials required by your local backend configuration

### 1. Backend

From the project root:

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
uvicorn main:app --reload
```

The API is served at `http://127.0.0.1:8000` by default.

> Configure your local API credentials and database settings as required by your backend before starting data collection. Never commit secrets to GitHub.

### 2. Frontend

In a second terminal, from the project root:

```bash
cd frontend
npm install
npm run dev
```

Open the local URL shown by Vite in the terminal.

## 🔮 Future Improvements

- Reduce forecasting and prediction-interval computation time.
- Collect more historical market snapshots.
- Validate interval coverage on additional unseen data.
- Expand market analysis tools.

## 🎓 About

Developed as part of **Project & Portfolio IV** to apply full-stack development, data analysis, and machine learning to a practical project.

*Azeroth Analytics is an educational project and is not affiliated with or endorsed by Blizzard Entertainment.*
