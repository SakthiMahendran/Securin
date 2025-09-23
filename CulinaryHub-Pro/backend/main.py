from fastapi import FastAPI, HTTPException, Query, Depends, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy import create_engine, Column, Integer, String, Float, Text, JSON, text, func
from sqlalchemy.orm import declarative_base, sessionmaker, Session
from pydantic import BaseModel
from typing import Optional, List, Dict, Any
import json
import math
import re
import os
import logging
import time
from datetime import datetime

# Database configuration
import os
DATABASE_PATH = os.path.join(os.path.dirname(os.path.dirname(__file__)), "database", "recipes.db")
DATABASE_URL = f"sqlite:///{DATABASE_PATH}"
engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

class Recipe(Base):
    __tablename__ = "recipes"
    
    id = Column(Integer, primary_key=True, index=True)
    cuisine = Column(String, index=True)
    title = Column(String, index=True)
    rating = Column(Float, index=True)
    prep_time = Column(Integer)
    cook_time = Column(Integer)
    total_time = Column(Integer, index=True)
    description = Column(Text)
    nutrients = Column(JSON)
    serves = Column(String)

Base.metadata.create_all(bind=engine)

class RecipeResponse(BaseModel):
    id: int
    cuisine: Optional[str]
    title: Optional[str]
    rating: Optional[float]
    prep_time: Optional[int]
    cook_time: Optional[int]
    total_time: Optional[int]
    description: Optional[str]
    nutrients: Optional[Dict[str, Any]]
    serves: Optional[str]

class PaginatedResponse(BaseModel):
    page: int
    limit: int
    total: int
    data: List[RecipeResponse]

class SearchResponse(BaseModel):
    data: List[RecipeResponse]

class StatsResponse(BaseModel):
    total_recipes: int
    avg_rating: float
    categories: List[Dict[str, Any]]

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
    handlers=[
        logging.FileHandler("api_requests.log"),
        logging.StreamHandler()
    ]
)
logger = logging.getLogger("CulinaryHub-Pro")

# Create FastAPI app
app = FastAPI(
    title="CulinaryHub Pro API", 
    description="Professional Recipe Discovery Platform",
    version="2.0.0"
)

# Add request logging middleware
@app.middleware("http")
async def log_requests(request: Request, call_next):
    start_time = time.time()
    
    # Log request
    logger.info(f"REQUEST {request.method} {request.url.path} - Client: {request.client.host if request.client else 'Unknown'}")
    
    # Process request
    response = await call_next(request)
    
    # Calculate processing time
    process_time = time.time() - start_time
    
    # Log response
    logger.info(f"RESPONSE {request.method} {request.url.path} - Status: {response.status_code} - Time: {process_time:.3f}s")
    
    return response

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

def parse_numeric_filter(value: str) -> tuple:
    """Parse numeric filter strings like '>=4.5', '<=30', etc."""
    if value.startswith(">="):
        return ">=", float(value[2:])
    elif value.startswith("<="):
        return "<=", float(value[2:])
    elif value.startswith(">"):
        return ">", float(value[1:])
    elif value.startswith("<"):
        return "<", float(value[1:])
    elif value.startswith("="):
        return "=", float(value[1:])
    else:
        return "=", float(value)

def extract_calories_from_nutrients(nutrients: dict) -> Optional[float]:
    """Extract calories value from nutrients JSON"""
    if not nutrients or "calories" not in nutrients:
        return None
    calories_str = nutrients["calories"]
    if isinstance(calories_str, str):
        match = re.search(r'(\d+(?:\.\d+)?)', calories_str)
        if match:
            return float(match.group(1))
    return None

@app.get("/")
def root():
    return {
        "message": "CulinaryHub Pro API is running",
        "version": "2.0.0",
        "docs": "/docs"
    }

@app.get("/api/stats", response_model=StatsResponse)
def get_stats(db: Session = Depends(get_db)):
    """Get application statistics"""
    
    # Total recipes
    total = db.query(Recipe).count()
    
    # Average rating
    avg_rating_result = db.execute(text("SELECT AVG(rating) FROM recipes WHERE rating IS NOT NULL")).fetchone()
    avg_rating = round(avg_rating_result[0] if avg_rating_result[0] else 0, 2)
    
    # Category counts
    categories_result = db.execute(text("""
        SELECT cuisine, COUNT(*) as count 
        FROM recipes 
        WHERE cuisine IS NOT NULL AND cuisine != '' 
        GROUP BY cuisine 
        ORDER BY count DESC
    """)).fetchall()
    
    categories = [{"name": cat, "count": count} for cat, count in categories_result]
    
    return StatsResponse(
        total_recipes=total,
        avg_rating=avg_rating,
        categories=categories
    )

@app.get("/api/recipes", response_model=PaginatedResponse)
def get_recipes(
    page: int = Query(1, ge=1, description="Page number"),
    limit: int = Query(12, ge=1, le=50, description="Items per page"),
    category: Optional[str] = Query(None, description="Filter by category"),
    db: Session = Depends(get_db)
):
    """Get paginated recipes with optional category filter"""
    
    offset = (page - 1) * limit
    
    # Build query
    query = db.query(Recipe)
    
    if category and category != "All Categories":
        query = query.filter(Recipe.cuisine == category)
    
    # Get total count
    total = query.count()
    
    # Get recipes with pagination
    recipes = query.order_by(Recipe.rating.desc().nulls_last()).offset(offset).limit(limit).all()
    
    return PaginatedResponse(
        page=page,
        limit=limit,
        total=total,
        data=[RecipeResponse(**recipe.__dict__) for recipe in recipes]
    )

@app.get("/api/recipes/search", response_model=SearchResponse)
def search_recipes(
    q: Optional[str] = Query(None, description="Search query for recipe title"),
    category: Optional[str] = Query(None, description="Filter by category"),
    rating: Optional[str] = Query(None, description="Rating filter (e.g., '>=4.5')"),
    max_time: Optional[int] = Query(None, description="Maximum cooking time in minutes"),
    max_calories: Optional[int] = Query(None, description="Maximum calories"),
    limit: int = Query(50, ge=1, le=100, description="Maximum results to return"),
    db: Session = Depends(get_db)
):
    """Advanced recipe search with multiple filters"""
    
    query = db.query(Recipe)
    
    # Text search in title
    if q:
        query = query.filter(Recipe.title.ilike(f"%{q}%"))
    
    # Category filter
    if category and category != "All Categories":
        query = query.filter(Recipe.cuisine == category)
    
    # Rating filter
    if rating:
        try:
            operator, value = parse_numeric_filter(rating)
            if operator == ">=":
                query = query.filter(Recipe.rating >= value)
            elif operator == "<=":
                query = query.filter(Recipe.rating <= value)
            elif operator == ">":
                query = query.filter(Recipe.rating > value)
            elif operator == "<":
                query = query.filter(Recipe.rating < value)
            elif operator == "=":
                query = query.filter(Recipe.rating == value)
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid rating filter format")
    
    # Time filter
    if max_time:
        query = query.filter(Recipe.total_time <= max_time)
    
    # Get recipes
    recipes = query.order_by(Recipe.rating.desc().nulls_last()).limit(limit).all()
    
    # Calories filter (post-processing since it's in JSON)
    if max_calories:
        filtered_recipes = []
        for recipe in recipes:
            recipe_calories = extract_calories_from_nutrients(recipe.nutrients)
            if recipe_calories is None or recipe_calories <= max_calories:
                filtered_recipes.append(recipe)
        recipes = filtered_recipes
    
    return SearchResponse(
        data=[RecipeResponse(**recipe.__dict__) for recipe in recipes]
    )

@app.get("/api/recipes/{recipe_id}", response_model=RecipeResponse)
def get_recipe(recipe_id: int, db: Session = Depends(get_db)):
    """Get a specific recipe by ID"""
    
    recipe = db.query(Recipe).filter(Recipe.id == recipe_id).first()
    if not recipe:
        raise HTTPException(status_code=404, detail="Recipe not found")
    
    return RecipeResponse(**recipe.__dict__)

@app.get("/api/categories")
def get_categories(db: Session = Depends(get_db)):
    """Get all available recipe categories"""
    
    categories = db.execute(text("""
        SELECT cuisine, COUNT(*) as count 
        FROM recipes 
        WHERE cuisine IS NOT NULL AND cuisine != '' 
        GROUP BY cuisine 
        ORDER BY count DESC
    """)).fetchall()
    
    return [{"name": cat, "count": count} for cat, count in categories]

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000, reload=True)
