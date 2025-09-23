#!/usr/bin/env python3
"""
Robust data loader to fix the missing records issue
Expected: 8451 records, Current: 8244 records, Missing: 207 records
"""

import json
import sqlite3
import os
import sys
from typing import Dict, Any, List
import logging

# Set up logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

class RecipeDataLoader:
    def __init__(self, db_path: str = "CulinaryHub-Pro/database/recipes.db"):
        self.db_path = db_path
        self.failed_records = []
        self.success_count = 0
        self.duplicate_count = 0
        
    def create_database_schema(self):
        """Create the database schema if it doesn't exist"""
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        
        # Create recipes table with proper schema
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS recipes (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                cuisine VARCHAR,
                title VARCHAR,
                rating FLOAT,
                prep_time INTEGER,
                cook_time INTEGER,
                total_time INTEGER,
                description TEXT,
                nutrients JSON,
                serves VARCHAR
            )
        ''')
        
        # Create indexes for better performance
        cursor.execute('CREATE INDEX IF NOT EXISTS idx_cuisine ON recipes(cuisine)')
        cursor.execute('CREATE INDEX IF NOT EXISTS idx_title ON recipes(title)')
        cursor.execute('CREATE INDEX IF NOT EXISTS idx_rating ON recipes(rating)')
        cursor.execute('CREATE INDEX IF NOT EXISTS idx_total_time ON recipes(total_time)')
        
        conn.commit()
        conn.close()
        logger.info("Database schema created/verified")
    
    def clear_database(self):
        """Clear all existing records from the database"""
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        cursor.execute('DELETE FROM recipes')
        cursor.execute('DELETE FROM sqlite_sequence WHERE name="recipes"')  # Reset auto-increment
        conn.commit()
        conn.close()
        logger.info("Database cleared")
    
    def normalize_recipe_data(self, recipe: Dict[str, Any]) -> Dict[str, Any]:
        """Normalize and validate recipe data"""
        normalized = {}
        
        # Handle cuisine
        normalized['cuisine'] = recipe.get('cuisine', '').strip() if recipe.get('cuisine') else None
        
        # Handle title - required field
        title = recipe.get('title', '').strip()
        if not title:
            raise ValueError("Recipe title is required")
        normalized['title'] = title
        
        # Handle rating
        rating = recipe.get('rating')
        if rating is not None:
            try:
                rating_val = float(rating)
                normalized['rating'] = rating_val if 0 <= rating_val <= 5 else None
            except (ValueError, TypeError):
                normalized['rating'] = None
        else:
            normalized['rating'] = None
        
        # Handle times
        for time_field in ['prep_time', 'cook_time', 'total_time']:
            time_val = recipe.get(time_field)
            if time_val is not None:
                try:
                    normalized[time_field] = int(float(time_val)) if time_val != '' else None
                except (ValueError, TypeError):
                    normalized[time_field] = None
            else:
                normalized[time_field] = None
        
        # Handle description
        normalized['description'] = recipe.get('description', '').strip() if recipe.get('description') else None
        
        # Handle nutrients - keep as JSON string
        nutrients = recipe.get('nutrients')
        if nutrients and isinstance(nutrients, dict):
            normalized['nutrients'] = json.dumps(nutrients)
        else:
            normalized['nutrients'] = None
        
        # Handle serves
        normalized['serves'] = recipe.get('serves', '').strip() if recipe.get('serves') else None
        
        return normalized
    
    def insert_recipe_batch(self, recipes: List[Dict[str, Any]], batch_size: int = 1000):
        """Insert recipes in batches with error handling"""
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        
        insert_sql = '''
            INSERT INTO recipes (cuisine, title, rating, prep_time, cook_time, total_time, description, nutrients, serves)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        '''
        
        batch = []
        for i, recipe in enumerate(recipes):
            try:
                normalized = self.normalize_recipe_data(recipe)
                batch.append((
                    normalized['cuisine'],
                    normalized['title'],
                    normalized['rating'],
                    normalized['prep_time'],
                    normalized['cook_time'],
                    normalized['total_time'],
                    normalized['description'],
                    normalized['nutrients'],
                    normalized['serves']
                ))
                
                # Process batch when it reaches batch_size
                if len(batch) >= batch_size:
                    try:
                        cursor.executemany(insert_sql, batch)
                        conn.commit()
                        self.success_count += len(batch)
                        logger.info(f"Inserted batch of {len(batch)} records. Total: {self.success_count}")
                        batch = []
                    except sqlite3.Error as e:
                        logger.error(f"Batch insert failed: {e}")
                        # Try inserting one by one to identify problematic records
                        for record in batch:
                            try:
                                cursor.execute(insert_sql, record)
                                conn.commit()
                                self.success_count += 1
                            except sqlite3.Error as single_error:
                                self.failed_records.append({
                                    'record': record,
                                    'error': str(single_error)
                                })
                        batch = []
                        
            except Exception as e:
                self.failed_records.append({
                    'record': recipe,
                    'error': str(e)
                })
                continue
        
        # Insert remaining records in batch
        if batch:
            try:
                cursor.executemany(insert_sql, batch)
                conn.commit()
                self.success_count += len(batch)
                logger.info(f"Inserted final batch of {len(batch)} records. Total: {self.success_count}")
            except sqlite3.Error as e:
                logger.error(f"Final batch insert failed: {e}")
                # Try inserting one by one
                for record in batch:
                    try:
                        cursor.execute(insert_sql, record)
                        conn.commit()
                        self.success_count += 1
                    except sqlite3.Error as single_error:
                        self.failed_records.append({
                            'record': record,
                            'error': str(single_error)
                        })
        
        conn.close()
    
    def load_from_json_file(self, json_file_path: str):
        """Load recipes from a JSON file"""
        if not os.path.exists(json_file_path):
            logger.error(f"JSON file not found: {json_file_path}")
            return False
        
        try:
            logger.info(f"Loading data from {json_file_path}")
            with open(json_file_path, 'r', encoding='utf-8') as f:
                data = json.load(f)
            
            if isinstance(data, list):
                recipes = data
            elif isinstance(data, dict) and 'recipes' in data:
                recipes = data['recipes']
            else:
                logger.error("Invalid JSON format. Expected list of recipes or dict with 'recipes' key")
                return False
            
            logger.info(f"Found {len(recipes)} recipes in JSON file")
            self.insert_recipe_batch(recipes)
            
            return True
            
        except Exception as e:
            logger.error(f"Error loading JSON file: {e}")
            return False
    
    def create_sample_data_loader(self):
        """Create a sample data loader script for US_recipes.json"""
        sample_script = '''#!/usr/bin/env python3
"""
Sample script to load US_recipes.json data
Place this script in the same directory as your US_recipes.json file
"""

import sys
import os

# Add the path to the fix_data_loader module
sys.path.append(r'E:\\Securin')

from fix_data_loader import RecipeDataLoader

def main():
    # Path to your US_recipes.json file
    json_file = "US_recipes.json"  # Update this path as needed
    
    if not os.path.exists(json_file):
        print(f"Error: {json_file} not found in current directory")
        print("Please ensure the US_recipes.json file is in the same directory as this script")
        return
    
    # Initialize the loader
    loader = RecipeDataLoader(db_path=r"E:\\Securin\\CulinaryHub-Pro\\database\\recipes.db")
    
    # Clear existing data
    print("Clearing existing database...")
    loader.clear_database()
    
    # Load new data
    print("Loading data from JSON file...")
    success = loader.load_from_json_file(json_file)
    
    if success:
        print(f"\\nData loading completed!")
        print(f"Successfully loaded: {loader.success_count} records")
        print(f"Failed records: {len(loader.failed_records)}")
        
        if loader.failed_records:
            print("\\nFirst 5 failed records:")
            for i, failed in enumerate(loader.failed_records[:5]):
                print(f"  {i+1}. Error: {failed['error']}")
    else:
        print("Data loading failed!")

if __name__ == "__main__":
    main()
'''
        
        with open('load_us_recipes.py', 'w', encoding='utf-8') as f:
            f.write(sample_script)
        
        logger.info("Created sample data loader script: load_us_recipes.py")
    
    def get_current_stats(self):
        """Get current database statistics"""
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        
        cursor.execute("SELECT COUNT(*) FROM recipes")
        total_count = cursor.fetchone()[0]
        
        cursor.execute("SELECT COUNT(DISTINCT title) FROM recipes")
        unique_titles = cursor.fetchone()[0]
        
        cursor.execute("SELECT COUNT(*) FROM recipes WHERE rating IS NOT NULL")
        with_ratings = cursor.fetchone()[0]
        
        cursor.execute("SELECT COUNT(*) FROM recipes WHERE cuisine IS NOT NULL AND cuisine != ''")
        with_cuisine = cursor.fetchone()[0]
        
        conn.close()
        
        return {
            'total_records': total_count,
            'unique_titles': unique_titles,
            'with_ratings': with_ratings,
            'with_cuisine': with_cuisine
        }

def main():
    print("=== Recipe Data Loader Fix ===")
    
    # Initialize loader
    loader = RecipeDataLoader()
    
    # Create database schema
    loader.create_database_schema()
    
    # Get current stats
    current_stats = loader.get_current_stats()
    print(f"Current database stats:")
    print(f"  Total records: {current_stats['total_records']}")
    print(f"  Unique titles: {current_stats['unique_titles']}")
    print(f"  Records with ratings: {current_stats['with_ratings']}")
    print(f"  Records with cuisine: {current_stats['with_cuisine']}")
    
    # Create sample loader script
    loader.create_sample_data_loader()
    
    print(f"\n=== Instructions ===")
    print(f"1. Locate your US_recipes.json file (should contain 8451 records)")
    print(f"2. Copy the 'load_us_recipes.py' script to the same directory as US_recipes.json")
    print(f"3. Run: python load_us_recipes.py")
    print(f"4. This will clear the database and reload all records properly")
    
    print(f"\nAlternatively, if you have the JSON file path, you can use this loader directly:")
    print(f"  loader = RecipeDataLoader()")
    print(f"  loader.clear_database()")
    print(f"  loader.load_from_json_file('path/to/US_recipes.json')")

if __name__ == "__main__":
    main()
