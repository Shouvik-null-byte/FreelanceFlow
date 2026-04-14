from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.config import settings
from app.routes import clients, invoices, earnings, taxes, auth

app = FastAPI(title="FreelancerFlow API", version="1.0.0")

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(auth.router)
app.include_router(clients.router)
app.include_router(invoices.router)
app.include_router(earnings.router)
app.include_router(taxes.router)

@app.get("/")
async def root():
    return {"message": "FreelancerFlow API is running", "status": "healthy"}

@app.get("/health")
async def health_check():
    return {"status": "ok"}
