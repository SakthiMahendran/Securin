#!/usr/bin/env python3
"""
Script to analyze the data discrepancy between JSON source and database
Expected: 8451 records
Current DB: 8244 records
Missing: 207 records
"""

import json
import sqlite3
import os
from pathlib import Path

def find_json_files():
    """Find all JSON files that might contain recipe data"""
    json_files = []
    
    # Search in current directory and subdirectories
    for root, dirs, files in os.walk('.'):
        # Skip venv directory
        if 'venv' in root:
            continue
        for file in files:
            if file.endswith('.json') and ('recipe' in file.lower() or 'US' in file):
                json_files.append(os.path.join(root, file))
    
    return json_files

def count_json_records(file_path):
    """Count records in a JSON file"""
    try:
        with open(file_path, 'r', encoding='utf-8') as f:
            data = json.load(f)
            if isinstance(data, list):
                return len(data)
            elif isinstance(data, dict):
                return 1
            else:
                return 0
    except Exception as e:
        print(f"Error reading {file_path}: {e}")
        return 0

def count_db_records():
    """Count records in the database"""
    db_path = "CulinaryHub-Pro/database/recipes.db"
    if not os.path.exists(db_path):
        print(f"Database not found at {db_path}")
        return 0
    
    try:
        conn = sqlite3.connect(db_path)
        cursor = conn.cursor()
        cursor.execute("SELECT COUNT(*) FROM recipes")
        count = cursor.fetchone()[0]
        conn.close()
        return count
    except Exception as e:
        print(f"Error reading database: {e}")
        return 0

def analyze_db_schema():
    """Analyze database schema and sample data"""
    db_path = "CulinaryHub-Pro/database/recipes.db"
    if not os.path.exists(db_path):
        return
    
    try:
        conn = sqlite3.connect(db_path)
        cursor = conn.cursor()
        
        # Get table schema
        cursor.execute("PRAGMA table_info(recipes)")
        schema = cursor.fetchall()
        print("\nDatabase Schema:")
        for col in schema:
            print(f"  {col[1]} ({col[2]})")
        
        # Get sample records
        cursor.execute("SELECT * FROM recipes LIMIT 3")
        samples = cursor.fetchall()
        print(f"\nSample records (first 3):")
        for i, record in enumerate(samples, 1):
            print(f"  Record {i}: ID={record[0]}, Title='{record[2][:50]}...' if len > 50")
        
        # Check for NULL or empty values that might indicate data loss
        cursor.execute("SELECT COUNT(*) FROM recipes WHERE title IS NULL OR title = ''")
        null_titles = cursor.fetchone()[0]
        
        cursor.execute("SELECT COUNT(*) FROM recipes WHERE cuisine IS NULL OR cuisine = ''")
        null_cuisines = cursor.fetchone()[0]
        
        print(f"\nData Quality Check:")
        print(f"  Records with NULL/empty titles: {null_titles}")
        print(f"  Records with NULL/empty cuisines: {null_cuisines}")
        
        conn.close()
    except Exception as e:
        print(f"Error analyzing database: {e}")

def main():
    print("=== Recipe Data Analysis ===")
    print(f"Expected records: 8451")
    
    # Count database records
    db_count = count_db_records()
    print(f"Database records: {db_count}")
    print(f"Missing records: {8451 - db_count}")
    
    # Find and analyze JSON files
    print(f"\nSearching for JSON files...")
    json_files = find_json_files()
    
    if json_files:
        print(f"Found JSON files:")
        total_json_records = 0
        for file_path in json_files:
            count = count_json_records(file_path)
            print(f"  {file_path}: {count} records")
            total_json_records += count
        
        print(f"\nTotal JSON records: {total_json_records}")
    else:
        print("No JSON files found in current directory")
    
    # Analyze database
    analyze_db_schema()
    
    print(f"\n=== Analysis Complete ===")
    print(f"The discrepancy suggests that {8451 - db_count} records are being lost during data injection.")
    print(f"This could be due to:")
    print(f"  1. Data validation failures")
    print(f"  2. Duplicate key constraints")
    print(f"  3. Malformed JSON records")
    print(f"  4. Database transaction issues")
    print(f"  5. Incomplete data loading script")

if __name__ == "__main__":
    main()
